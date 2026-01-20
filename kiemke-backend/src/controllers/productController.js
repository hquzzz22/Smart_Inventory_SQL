const { Product, Category, Warehouse } = require("../models");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, category } = req.query;
  const where = {};
  
  if (search) {
    where[Op.or] = [
      { code: { [Op.like]: `%${search}%` } },
      { name: { [Op.like]: `%${search}%` } },
    ];
  }
  if (category) where.categoryId = category;

  const offset = (page - 1) * limit;
  const { count, rows: products } = await Product.findAndCountAll({
    where,
    include: [
      {
        model: Category,
        as: "category",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
        required: false, // Không bắt buộc để hiển thị cả sản phẩm chưa gán kho
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    products,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const product = await Product.findByPk(req.params.id, {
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
  return successResponse(res, product);
});

const create = asyncHandler(async (req, res) => {
  // Frontend hiện đang gửi `category` và `warehouse` (theo legacy Mongo),
  // nhưng Sequelize model cần `categoryId` và `warehouseId`.
  const payload = { ...req.body };
  if (payload.categoryId == null && payload.category != null) {
    payload.categoryId = payload.category;
  }
  if (payload.warehouseId == null && payload.warehouse != null) {
    payload.warehouseId = payload.warehouse;
  }
  delete payload.category;
  delete payload.warehouse;

  const product = await Product.create(payload);
  
  const populated = await Product.findByPk(product.id, {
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
  
  return createdResponse(res, populated);
});

const update = asyncHandler(async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) {
    return errorResponse(res, "Không tìm thấy sản phẩm", HTTP_STATUS.NOT_FOUND);
  }

  const payload = { ...req.body };
  if (payload.categoryId == null && payload.category != null) {
    payload.categoryId = payload.category;
  }
  if (payload.warehouseId == null && payload.warehouse != null) {
    payload.warehouseId = payload.warehouse;
  }
  delete payload.category;
  delete payload.warehouse;

  await product.update(payload);
  
  const updated = await Product.findByPk(product.id, {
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
  
  return successResponse(res, updated);
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) {
    return errorResponse(res, "Không tìm thấy sản phẩm", HTTP_STATUS.NOT_FOUND);
  }
  await product.destroy();
  return successResponse(res, null, "Xóa sản phẩm thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteProduct };
