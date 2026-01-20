const { Warehouse } = require("../models");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, type } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { code: { [Op.like]: `%${search}%` } },
      { name: { [Op.like]: `%${search}%` } },
    ];
  }
  if (type) where.type = type;

  const offset = (page - 1) * limit;
  const { count, rows: warehouses } = await Warehouse.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    warehouses,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.findByPk(req.params.id);
  if (!warehouse) {
    return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, warehouse);
});

const create = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.create(req.body);
  return createdResponse(res, warehouse);
});

const update = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.findByPk(req.params.id);
  if (!warehouse) {
    return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
  }

  await warehouse.update(req.body);
  return successResponse(res, warehouse);
});

const deleteWarehouse = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.findByPk(req.params.id);
  if (!warehouse) {
    return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
  }
  await warehouse.destroy();
  return successResponse(res, null, "Xóa kho thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteWarehouse };
