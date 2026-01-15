const Agent = require("../models/Agent");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search } = req.query;
  const query = {};
  if (search) {
    query.$or = [
      { code: { $regex: search, $options: "i" } },
      { name: { $regex: search, $options: "i" } },
    ];
  }

  const agents = await Agent.find(query)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Agent.countDocuments(query);
  return successResponse(res, {
    agents,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const agent = await Agent.findById(req.params.id);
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
  const agent = await Agent.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!agent) {
    return errorResponse(res, "Không tìm thấy đại lý", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, agent);
});

const deleteAgent = asyncHandler(async (req, res) => {
  const agent = await Agent.findById(req.params.id);
  if (!agent) {
    return errorResponse(res, "Không tìm thấy đại lý", HTTP_STATUS.NOT_FOUND);
  }
  await agent.deleteOne();
  return successResponse(res, null, "Xóa đại lý thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteAgent };
