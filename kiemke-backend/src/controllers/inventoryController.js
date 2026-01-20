const { InventoryCard, Product, Warehouse, Category } = require("../models");
const { Op } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getCards = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, warehouse, product } = req.query;
  const where = {};
  if (warehouse) where.warehouseId = warehouse;
  if (product) where.productId = product;

  const offset = (page - 1) * limit;
  const { count, rows: cards } = await InventoryCard.findAndCountAll({
    where,
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
      {
        model: Product,
        as: "product",
        attributes: ["name", "code", "unit"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    cards,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getCardById = asyncHandler(async (req, res) => {
  const card = await InventoryCard.findByPk(req.params.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
      {
        model: Product,
        as: "product",
        attributes: ["name", "code", "unit"],
      },
    ],
  });
  
  if (!card) {
    return errorResponse(res, "Không tìm thấy thẻ kho", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, card);
});

const getCardByProduct = asyncHandler(async (req, res) => {
  const { productId, warehouseId } = req.params;
  const card = await InventoryCard.findOne({
    where: {
      productId,
      warehouseId,
    },
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
      {
        model: Product,
        as: "product",
        attributes: ["name", "code", "unit"],
      },
    ],
  });
  
  if (!card) {
    return errorResponse(res, "Không tìm thấy thẻ kho", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, card);
});

// Lấy lịch sử giao dịch của một sản phẩm trong kho
const getTransactionHistory = asyncHandler(async (req, res) => {
  const { productId, warehouseId } = req.params;
  const { startDate, endDate } = req.query;

  const product = await Product.findByPk(productId, {
    include: [
      {
        model: Category,
        as: "category",
        attributes: ["name", "code"],
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
    ],
  });

  if (!product) {
    return errorResponse(res, "Không tìm thấy sản phẩm", HTTP_STATUS.NOT_FOUND);
  }

  // Lấy lịch sử giao dịch
  const history = await InventoryCard.getTransactionHistory(
    productId,
    warehouseId,
    startDate,
    endDate
  );

  // Tính tổng nhập, tổng xuất, tồn đầu kỳ, tồn cuối kỳ
  let openingBalance = 0;
  let totalReceipt = 0;
  let totalIssue = 0;
  let closingBalance = 0;

  if (history.length > 0) {
    // Tồn đầu kỳ = balance của giao dịch đầu tiên - quantityIn + quantityOut
    const firstTransaction = history[0];
    openingBalance =
      parseFloat(firstTransaction.balance) -
      parseFloat(firstTransaction.quantityIn || 0) +
      parseFloat(firstTransaction.quantityOut || 0);

    // Tồn cuối kỳ = balance của giao dịch cuối cùng
    const lastTransaction = history[history.length - 1];
    closingBalance = parseFloat(lastTransaction.balance);

    // Tính tổng nhập và xuất
    history.forEach((transaction) => {
      totalReceipt += parseFloat(transaction.quantityIn || 0);
      totalIssue += parseFloat(transaction.quantityOut || 0);
    });
  } else {
    // Nếu không có lịch sử, lấy tồn hiện tại từ product
    closingBalance = parseFloat(product.currentStock || 0);
    openingBalance = closingBalance;
  }

  const warehouse = await Warehouse.findByPk(warehouseId);

  return successResponse(res, {
    product: {
      id: product.id,
      code: product.code,
      name: product.name,
      unit: product.unit,
      price: product.price,
      minStock: product.minStock,
      maxStock: product.maxStock,
      currentStock: product.currentStock,
      model: product.model,
      description: product.description,
      category: product.category,
      warehouse: product.warehouse,
    },
    warehouse: warehouse
      ? {
          id: warehouse.id,
          code: warehouse.code,
          name: warehouse.name,
        }
      : null,
    history,
    summary: {
      openingBalance,
      totalReceipt,
      totalIssue,
      closingBalance,
    },
  });
});

// Lấy danh sách thẻ kho tổng hợp (mỗi sản phẩm trong mỗi kho một dòng)
const getCardSummary = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    warehouse,
    product,
    startDate,
    endDate,
  } = req.query;

  const where = {};
  if (warehouse) where.warehouseId = warehouse;
  if (product) where.id = product;

  const offset = (page - 1) * limit;
  const { count, rows: products } = await Product.findAndCountAll({
    where,
    include: [
      {
        model: Category,
        as: "category",
        attributes: ["name", "code"],
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  const cards = await Promise.all(
    products.map(async (product) => {
      const warehouseId = product.warehouseId;
      if (!warehouseId) return null;

      // Lấy lịch sử giao dịch
      const history = await InventoryCard.getTransactionHistory(
        product.id,
        warehouseId,
        startDate,
        endDate
      );

      let openingBalance = 0;
      let totalReceipt = 0;
      let totalIssue = 0;
      let closingBalance = parseFloat(product.currentStock || 0);

      if (history.length > 0) {
        const firstTransaction = history[0];
        openingBalance =
          parseFloat(firstTransaction.balance) -
          parseFloat(firstTransaction.quantityIn || 0) +
          parseFloat(firstTransaction.quantityOut || 0);
        const lastTransaction = history[history.length - 1];
        closingBalance = parseFloat(lastTransaction.balance);

        history.forEach((transaction) => {
          totalReceipt += parseFloat(transaction.quantityIn || 0);
          totalIssue += parseFloat(transaction.quantityOut || 0);
        });
      } else {
        openingBalance = closingBalance;
      }

      return {
        product: {
          id: product.id,
          code: product.code,
          name: product.name,
          unit: product.unit,
          price: product.price,
          minStock: product.minStock,
          maxStock: product.maxStock,
        },
        warehouse: product.warehouse,
        openingBalance,
        totalReceipt,
        totalIssue,
        closingBalance,
        transactionCount: history.length,
      };
    })
  );

  const filteredCards = cards.filter((card) => card !== null);

  return successResponse(res, {
    cards: filteredCards,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

module.exports = {
  getCards,
  getCardById,
  getCardByProduct,
  getTransactionHistory,
  getCardSummary,
};
