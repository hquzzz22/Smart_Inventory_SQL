const Category = require("../models/Category");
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

  const categories = await Category.find(query)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Category.countDocuments(query);
  return successResponse(res, {
    categories,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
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
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!category) {
    return errorResponse(res, "Không tìm thấy danh mục", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, category);
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return errorResponse(res, "Không tìm thấy danh mục", HTTP_STATUS.NOT_FOUND);
  }
  await category.deleteOne();
  return successResponse(res, null, "Xóa danh mục thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteCategory };
