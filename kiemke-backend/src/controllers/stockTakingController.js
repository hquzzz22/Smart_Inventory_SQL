const StockTaking = require("../models/StockTaking");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, warehouse } = req.query;
  const query = {};
  if (search) query.code = { $regex: search, $options: "i" };
  if (warehouse) query.warehouse = warehouse;

  const stockTakings = await StockTaking.find(query)
    .populate("warehouse", "name code")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await StockTaking.countDocuments(query);
  return successResponse(res, {
    stockTakings,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.findById(req.params.id)
    .populate("warehouse", "name code")
    .populate("items.product", "name code unit");
  if (!stockTaking) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu kiểm kê",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, stockTaking);
});

const create = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.create(req.body);
  const populated = await StockTaking.findById(stockTaking._id).populate(
    "warehouse",
    "name code"
  );
  return createdResponse(res, populated);
});

const update = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).populate("warehouse", "name code");
  if (!stockTaking) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu kiểm kê",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, stockTaking);
});

const deleteStockTaking = asyncHandler(async (req, res) => {
  const stockTaking = await StockTaking.findById(req.params.id);
  if (!stockTaking) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu kiểm kê",
      HTTP_STATUS.NOT_FOUND
    );
  }
  await stockTaking.deleteOne();
  return successResponse(res, null, "Xóa phiếu kiểm kê thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteStockTaking };
