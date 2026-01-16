const PurchaseOrder = require("../models/PurchaseOrder");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, status, supplier } = req.query;
  const query = {};
  if (search) query.code = { $regex: search, $options: "i" };
  if (status) query.status = status;
  if (supplier) query.supplier = supplier;

  const orders = await PurchaseOrder.find(query)
    .populate("supplier", "name code")
    .populate("agent", "name code")
    .populate("warehouse", "name code type")
    .populate("sourceWarehouse", "name code type")
    .populate("items.product", "name code unit price")
    .populate("createdBy", "fullName username")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await PurchaseOrder.countDocuments(query);
  return successResponse(res, {
    orders,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findById(req.params.id)
    .populate("supplier", "name code")
    .populate("agent", "name code")
    .populate("warehouse", "name code type")
    .populate("sourceWarehouse", "name code type")
    .populate("items.product", "name code unit price")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username");
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, order);
});

const create = asyncHandler(async (req, res) => {
  console.log("Creating purchase order with data:", JSON.stringify(req.body, null, 2));
  
  // Chuẩn bị dữ liệu
  const orderData = {
    ...req.body,
    createdBy: req.user.id,
    status: req.body.status || "PENDING",
  };

  // Convert date strings to Date objects
  if (orderData.orderDate && typeof orderData.orderDate === "string") {
    orderData.orderDate = new Date(orderData.orderDate);
  }
  if (orderData.expectedDate && typeof orderData.expectedDate === "string") {
    orderData.expectedDate = new Date(orderData.expectedDate);
  }

  // Validate: phải có supplier hoặc agent tùy theo orderType
  if (orderData.orderType === "SUPPLIER" && !orderData.supplier) {
    return errorResponse(res, "Đơn hàng từ nhà cung cấp phải có nhà cung cấp", HTTP_STATUS.BAD_REQUEST);
  }
  if (orderData.orderType === "AGENT" && !orderData.agent) {
    return errorResponse(res, "Đơn hàng từ đại lý phải có đại lý", HTTP_STATUS.BAD_REQUEST);
  }

  // Validate items
  if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
    return errorResponse(res, "Phải có ít nhất 1 mặt hàng", HTTP_STATUS.BAD_REQUEST);
  }

  // Đảm bảo items có amount được tính
  if (orderData.items && orderData.items.length > 0) {
    orderData.items = orderData.items.map(item => ({
      ...item,
      amount: item.amount || (item.quantity * item.price),
    }));
    // Tính totalAmount nếu chưa có
    if (!orderData.totalAmount) {
      orderData.totalAmount = orderData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
    }
  } else {
    orderData.totalAmount = 0;
  }

  // Xử lý các trường ObjectId rỗng
  if (orderData.supplier === "" || orderData.supplier === null) {
    delete orderData.supplier;
  }
  if (orderData.agent === "" || orderData.agent === null) {
    delete orderData.agent;
  }
  if (orderData.sourceWarehouse === "" || orderData.sourceWarehouse === null) {
    delete orderData.sourceWarehouse;
  }

  console.log("Order data before create:", JSON.stringify(orderData, null, 2));
  
  try {
    const order = await PurchaseOrder.create(orderData);
    const populated = await PurchaseOrder.findById(order._id)
      .populate("supplier", "name code")
      .populate("agent", "name code")
      .populate("warehouse", "name code type")
      .populate("sourceWarehouse", "name code type")
      .populate("items.product", "name code unit")
      .populate("createdBy", "fullName username");
    return createdResponse(res, populated);
  } catch (error) {
    console.error("Error creating purchase order:", error);
    console.error("Error stack:", error.stack);
    throw error;
  }
});

const update = asyncHandler(async (req, res) => {
  // Chuẩn bị dữ liệu
  const updateData = { ...req.body };

  // Convert date strings to Date objects
  if (updateData.orderDate && typeof updateData.orderDate === "string") {
    updateData.orderDate = new Date(updateData.orderDate);
  }
  if (updateData.expectedDate && typeof updateData.expectedDate === "string") {
    updateData.expectedDate = new Date(updateData.expectedDate);
  }

  // Xử lý các trường ObjectId rỗng
  if (updateData.supplier === "" || updateData.supplier === null) {
    delete updateData.supplier;
  }
  if (updateData.agent === "" || updateData.agent === null) {
    delete updateData.agent;
  }
  if (updateData.sourceWarehouse === "" || updateData.sourceWarehouse === null) {
    delete updateData.sourceWarehouse;
  }

  // Đảm bảo items có amount được tính
  if (updateData.items && updateData.items.length > 0) {
    updateData.items = updateData.items.map(item => ({
      ...item,
      amount: item.amount || (item.quantity * item.price),
    }));
    // Tính totalAmount nếu chưa có
    if (!updateData.totalAmount) {
      updateData.totalAmount = updateData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
    }
  }

  const order = await PurchaseOrder.findByIdAndUpdate(
    req.params.id,
    updateData,
    { new: true, runValidators: true }
  )
    .populate("supplier", "name code")
    .populate("agent", "name code")
    .populate("warehouse", "name code type")
    .populate("sourceWarehouse", "name code type")
    .populate("items.product", "name code unit")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username");
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, order);
});

const deleteOrder = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findById(req.params.id);
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }
  await order.deleteOne();
  return successResponse(res, null, "Xóa đơn đặt hàng thành công");
});

const approve = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findById(req.params.id);
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }

  // Chỉ duyệt được khi status là PENDING hoặc DRAFT
  if (order.status !== "PENDING" && order.status !== "DRAFT") {
    return errorResponse(
      res,
      "Chỉ có thể duyệt đơn đặt hàng ở trạng thái 'Chờ xử lý' hoặc 'Nháp'",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Cập nhật status và approvedBy
  order.status = "APPROVED";
  order.approvedBy = req.user.id;
  order.approvedAt = new Date();
  await order.save();

  const populated = await PurchaseOrder.findById(order._id)
    .populate("supplier", "name code")
    .populate("agent", "name code")
    .populate("warehouse", "name code type")
    .populate("sourceWarehouse", "name code type")
    .populate("items.product", "name code unit")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username");

  return successResponse(res, populated, "Duyệt đơn đặt hàng thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteOrder, approve };
