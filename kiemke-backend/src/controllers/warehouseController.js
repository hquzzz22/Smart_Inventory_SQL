const Warehouse = require("../models/Warehouse");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, type } = req.query;
  const query = {};

  if (search) {
    query.$or = [
      { code: { $regex: search, $options: "i" } },
      { name: { $regex: search, $options: "i" } },
    ];
  }
  if (type) query.type = type;

  const warehouses = await Warehouse.find(query)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Warehouse.countDocuments(query);
  return successResponse(res, {
    warehouses,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.findById(req.params.id);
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
  const warehouse = await Warehouse.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!warehouse) {
    return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, warehouse);
});

const deleteWarehouse = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.findById(req.params.id);
  if (!warehouse) {
    return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
  }
  await warehouse.deleteOne();
  return successResponse(res, null, "Xóa kho thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteWarehouse };
