const Supplier = require("../models/Supplier");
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

  const suppliers = await Supplier.find(query)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Supplier.countDocuments(query);
  return successResponse(res, {
    suppliers,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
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
  const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!supplier) {
    return errorResponse(
      res,
      "Không tìm thấy nhà cung cấp",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, supplier);
});

const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) {
    return errorResponse(
      res,
      "Không tìm thấy nhà cung cấp",
      HTTP_STATUS.NOT_FOUND
    );
  }
  await supplier.deleteOne();
  return successResponse(res, null, "Xóa nhà cung cấp thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteSupplier };
