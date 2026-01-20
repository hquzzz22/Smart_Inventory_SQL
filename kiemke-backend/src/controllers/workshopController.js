const { Workshop } = require("../models");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, isActive } = req.query;
  const where = {};
  
  if (search) {
    where[Op.or] = [
      { code: { [Op.like]: `%${search}%` } },
      { name: { [Op.like]: `%${search}%` } },
    ];
  }
  if (isActive !== undefined) {
    where.isActive = isActive === "true";
  }

  const offset = (page - 1) * limit;
  const { count, rows: workshops } = await Workshop.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    workshops,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findByPk(req.params.id);
  if (!workshop) {
    return errorResponse(
      res,
      "Không tìm thấy phân xưởng",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, workshop);
});

const create = asyncHandler(async (req, res) => {
  const workshop = await Workshop.create(req.body);
  return createdResponse(res, workshop);
});

const update = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findByPk(req.params.id);
  if (!workshop) {
    return errorResponse(
      res,
      "Không tìm thấy phân xưởng",
      HTTP_STATUS.NOT_FOUND
    );
  }

  await workshop.update(req.body);
  return successResponse(res, workshop);
});

const deleteWorkshop = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findByPk(req.params.id);
  if (!workshop) {
    return errorResponse(
      res,
      "Không tìm thấy phân xưởng",
      HTTP_STATUS.NOT_FOUND
    );
  }
  await workshop.destroy();
  return successResponse(res, null, "Xóa phân xưởng thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteWorkshop };
