const Product = require("../models/Product");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, category } = req.query;
  const query = {};
  if (search) {
    query.$or = [
      { code: { $regex: search, $options: "i" } },
      { name: { $regex: search, $options: "i" } },
    ];
  }
  if (category) query.category = category;

  const products = await Product.find(query)
    .populate("category", "name code")
    .populate("warehouse", "name code type")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Product.countDocuments(query);
  return successResponse(res, {
    products,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate("category", "name code")
    .populate("warehouse", "name code type");
  if (!product) {
    return errorResponse(res, "Không tìm thấy sản phẩm", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, product);
});

const create = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  const populated = await Product.findById(product._id)
    .populate("category", "name code")
    .populate("warehouse", "name code type");
  return createdResponse(res, populated);
});

const update = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate("category", "name code")
    .populate("warehouse", "name code type");
  if (!product) {
    return errorResponse(res, "Không tìm thấy sản phẩm", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, product);
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return errorResponse(res, "Không tìm thấy sản phẩm", HTTP_STATUS.NOT_FOUND);
  }
  await product.deleteOne();
  return successResponse(res, null, "Xóa sản phẩm thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteProduct };
