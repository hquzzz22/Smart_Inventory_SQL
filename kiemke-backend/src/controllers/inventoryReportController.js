const { InventoryCard, Product, Warehouse } = require("../models");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

// Lấy báo cáo biến động kho
const getInventoryMovementReport = asyncHandler(async (req, res) => {
  const { warehouse, startDate, endDate, period } = req.query;

  // Validate dates
  if (!startDate || !endDate) {
    return errorResponse(
      res,
      "Vui lòng cung cấp ngày bắt đầu và ngày kết thúc",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999); // Set to end of day

  if (start > end) {
    return errorResponse(
      res,
      "Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Get warehouse info if specified
  let warehouseInfo = null;
  if (warehouse) {
    warehouseInfo = await Warehouse.findByPk(warehouse);
    if (!warehouseInfo) {
      return errorResponse(
        res,
        "Không tìm thấy kho",
        HTTP_STATUS.NOT_FOUND
      );
    }
  }

  // Get all products that have transactions in the warehouse
  // First, get distinct products from InventoryCard
  const inventoryWhere = {
    transactionDate: { [Op.lte]: end },
  };
  if (warehouse) {
    inventoryWhere.warehouseId = warehouse;
  }

  const { sequelize } = require("../config/database");
  const distinctProductsResult = await InventoryCard.findAll({
    where: inventoryWhere,
    attributes: [[sequelize.fn("DISTINCT", sequelize.col("productId")), "productId"]],
    raw: true,
  });
  
  const distinctProductIds = distinctProductsResult
    .map((r) => r.productId)
    .filter(Boolean);
  
  // If no products found, try to get all products
  let products = [];
  if (distinctProductIds.length > 0) {
    products = await Product.findAll({
      where: { id: { [Op.in]: distinctProductIds } },
      order: [["code", "ASC"]],
    });
  } else {
    // If no transactions, get all products (for new warehouses)
    products = await Product.findAll({
      order: [["code", "ASC"]],
    });
  }

  if (products.length === 0) {
    return successResponse(res, {
      report: [],
      period: {
        startDate: start,
        endDate: end,
        period,
      },
      warehouse: warehouseInfo,
      summary: {
        totalProducts: 0,
        totalOpeningStock: 0,
        totalReceipt: 0,
        totalIssue: 0,
        totalClosingStock: 0,
      },
    });
  }

  // Get report data for each product
  const reportData = await Promise.all(
    products.map(async (product) => {
      // Determine which warehouse to use
      let productWarehouseId;
      if (warehouse) {
        // If warehouse is specified, use it
        productWarehouseId = warehouse;
      } else {
        // Otherwise, use product's warehouse
        productWarehouseId = product.warehouseId;
      }
      
      if (!productWarehouseId) {
        // Skip products without warehouse
        return null;
      }

      // Get opening stock (balance before startDate)
      const openingTransaction = await InventoryCard.findOne({
        where: {
          productId: product.id,
          warehouseId: productWarehouseId,
          transactionDate: { [Op.lt]: start },
        },
        order: [["transactionDate", "DESC"], ["createdAt", "DESC"]],
      });

      const openingStock = openingTransaction
        ? parseFloat(openingTransaction.balance)
        : 0;

      // Get transactions in period
      const periodTransactions = await InventoryCard.findAll({
        where: {
          productId: product.id,
          warehouseId: productWarehouseId,
          transactionDate: { [Op.between]: [start, end] },
        },
        order: [["transactionDate", "ASC"], ["createdAt", "ASC"]],
      });

      // Calculate totals
      const totalReceipt = periodTransactions.reduce(
        (sum, trans) => sum + parseFloat(trans.quantityIn || 0),
        0
      );
      const totalIssue = periodTransactions.reduce(
        (sum, trans) => sum + parseFloat(trans.quantityOut || 0),
        0
      );
      const closingStock = openingStock + totalReceipt - totalIssue;

      // Get warehouse info
      let whInfo = warehouseInfo;
      if (!whInfo && productWarehouseId) {
        whInfo = await Warehouse.findByPk(productWarehouseId);
      }

      return {
        product: {
          id: product.id,
          code: product.code,
          name: product.name,
          unit: product.unit,
        },
        warehouse: whInfo ? {
          id: whInfo.id,
          code: whInfo.code,
          name: whInfo.name,
        } : null,
        openingStock,
        totalReceipt,
        totalIssue,
        closingStock,
        transactions: periodTransactions.length,
      };
    })
  );

  // Filter out null results
  const filteredReportData = reportData.filter((item) => item !== null);

  // Calculate summary
  const summary = {
    totalProducts: filteredReportData.length,
    totalOpeningStock: filteredReportData.reduce(
      (sum, item) => sum + (item.openingStock || 0),
      0
    ),
    totalReceipt: filteredReportData.reduce(
      (sum, item) => sum + (item.totalReceipt || 0),
      0
    ),
    totalIssue: filteredReportData.reduce(
      (sum, item) => sum + (item.totalIssue || 0),
      0
    ),
    totalClosingStock: filteredReportData.reduce(
      (sum, item) => sum + (item.closingStock || 0),
      0
    ),
  };

  return successResponse(res, {
    report: filteredReportData,
    period: {
      startDate: start,
      endDate: end,
      period: period || "CUSTOM",
    },
    warehouse: warehouseInfo
      ? {
          id: warehouseInfo.id,
          code: warehouseInfo.code,
          name: warehouseInfo.name,
        }
      : null,
    summary,
  });
});

// Lấy danh sách kho để filter
const getWarehousesForReport = asyncHandler(async (req, res) => {
  const warehouses = await Warehouse.findAll({
    where: {
      isActive: { [Op.ne]: false },
    },
    attributes: ["code", "name", "type"],
    order: [["code", "ASC"]],
  });

  return successResponse(res, warehouses);
});

module.exports = {
  getInventoryMovementReport,
  getWarehousesForReport,
};
