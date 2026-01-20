const { Category } = require("../models");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search } = req.query;
  const where = {};
  
  if (search) {
    where[Op.or] = [
      { code: { [Op.like]: `%${search}%` } },
      { name: { [Op.like]: `%${search}%` } },
    ];
  }

  const offset = (page - 1) * limit;
  const { count, rows: categories } = await Category.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    categories,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) {
    return errorResponse(res, "Không tìm thấy danh mục", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, category);
});

const create = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  return createdResponse(res, category);
});

const update = asyncHandler(async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) {
    return errorResponse(res, "Không tìm thấy danh mục", HTTP_STATUS.NOT_FOUND);
  }

  await category.update(req.body);
  return successResponse(res, category);
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) {
    return errorResponse(res, "Không tìm thấy danh mục", HTTP_STATUS.NOT_FOUND);
  }
  await category.destroy();
  return successResponse(res, null, "Xóa danh mục thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteCategory };
