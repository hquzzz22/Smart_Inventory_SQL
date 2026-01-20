const { Agent } = require("../models");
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
  const { count, rows: agents } = await Agent.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    agents,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const agent = await Agent.findByPk(req.params.id);
  if (!agent) {
    return errorResponse(res, "Không tìm thấy đại lý", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, agent);
});

const create = asyncHandler(async (req, res) => {
  const agent = await Agent.create(req.body);
  return createdResponse(res, agent);
});

const update = asyncHandler(async (req, res) => {
  const agent = await Agent.findByPk(req.params.id);
  if (!agent) {
    return errorResponse(res, "Không tìm thấy đại lý", HTTP_STATUS.NOT_FOUND);
  }

  await agent.update(req.body);
  return successResponse(res, agent);
});

const deleteAgent = asyncHandler(async (req, res) => {
  const agent = await Agent.findByPk(req.params.id);
  if (!agent) {
    return errorResponse(res, "Không tìm thấy đại lý", HTTP_STATUS.NOT_FOUND);
  }
  await agent.destroy();
  return successResponse(res, null, "Xóa đại lý thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteAgent };
