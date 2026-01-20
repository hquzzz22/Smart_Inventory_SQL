const { Supplier } = require("../models");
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
  const { count, rows: suppliers } = await Supplier.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    suppliers,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByPk(req.params.id);
  if (!supplier) {
    return errorResponse(
      res,
      "Không tìm thấy nhà cung cấp",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, supplier);
});

const create = asyncHandler(async (req, res) => {
  const supplier = await Supplier.create(req.body);
  return createdResponse(res, supplier);
});

const update = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByPk(req.params.id);
  if (!supplier) {
    return errorResponse(
      res,
      "Không tìm thấy nhà cung cấp",
      HTTP_STATUS.NOT_FOUND
    );
  }

  await supplier.update(req.body);
  return successResponse(res, supplier);
});

const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByPk(req.params.id);
  if (!supplier) {
    return errorResponse(
      res,
      "Không tìm thấy nhà cung cấp",
      HTTP_STATUS.NOT_FOUND
    );
  }
  await supplier.destroy();
  return successResponse(res, null, "Xóa nhà cung cấp thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteSupplier };
