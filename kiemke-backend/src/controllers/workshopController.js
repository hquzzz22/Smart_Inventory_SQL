const Workshop = require("../models/Workshop");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, isActive } = req.query;
  const query = {};
  if (search) {
    query.$or = [
      { code: { $regex: search, $options: "i" } },
      { name: { $regex: search, $options: "i" } },
    ];
  }
  if (isActive !== undefined) {
    query.isActive = isActive === "true";
  }

  const workshops = await Workshop.find(query)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Workshop.countDocuments(query);
  return successResponse(res, {
    workshops,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findById(req.params.id);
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
  const workshop = await Workshop.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!workshop) {
    return errorResponse(
      res,
      "Không tìm thấy phân xưởng",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, workshop);
});

const deleteWorkshop = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findById(req.params.id);
  if (!workshop) {
    return errorResponse(
      res,
      "Không tìm thấy phân xưởng",
      HTTP_STATUS.NOT_FOUND
    );
  }
  await workshop.deleteOne();
  return successResponse(res, null, "Xóa phân xưởng thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteWorkshop };
