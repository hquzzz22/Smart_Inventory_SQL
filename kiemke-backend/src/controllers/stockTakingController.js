const { StockTaking, Warehouse, Product } = require("../models");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

// Helper function để populate items.product
const populateItemsProduct = async (items) => {
  if (!items || !Array.isArray(items)) return items;
  
  const productIds = items
    .map((item) => item.product || item.productId)
    .filter(Boolean);
  
  if (productIds.length === 0) return items;
  
  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds } },
    attributes: ["id", "name", "code", "unit"],
  });
  
  const productMap = {};
  products.forEach((p) => {
    productMap[p.id] = p;
  });
  
  return items.map((item) => ({
    ...item,
    product: productMap[item.product || item.productId] || null,
  }));
};

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, warehouse } = req.query;
  const where = {};
  
  if (search) {
    where.code = { [Op.like]: `%${search}%` };
  }
  if (warehouse) where.warehouseId = warehouse;

  const offset = (page - 1) * limit;
  const { count, rows: stockTakings } = await StockTaking.findAndCountAll({
    where,
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    stockTakings,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.findByPk(req.params.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
  });
  
  if (!stockTaking) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu kiểm kê",
      HTTP_STATUS.NOT_FOUND
    );
  }
  
  const stockTakingData = stockTaking.toJSON();
  stockTakingData.items = await populateItemsProduct(stockTakingData.items);
  
  return successResponse(res, stockTakingData);
});

const create = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.create(req.body);
  
  const populated = await StockTaking.findByPk(stockTaking.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
  });
  
  return createdResponse(res, populated);
});

const update = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.findByPk(req.params.id);
  if (!stockTaking) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu kiểm kê",
      HTTP_STATUS.NOT_FOUND
    );
  }

  await stockTaking.update(req.body);
  
  const updated = await StockTaking.findByPk(stockTaking.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
  });
  
  return successResponse(res, updated);
});

const deleteStockTaking = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.findByPk(req.params.id);
  if (!stockTaking) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu kiểm kê",
      HTTP_STATUS.NOT_FOUND
    );
  }
  await stockTaking.destroy();
  return successResponse(res, null, "Xóa phiếu kiểm kê thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteStockTaking };
