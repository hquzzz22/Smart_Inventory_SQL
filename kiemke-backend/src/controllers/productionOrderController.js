const ProductionOrder = require("../models/ProductionOrder");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const {
  HTTP_STATUS,
  PRODUCTION_ORDER_STATUS,
  USER_ROLES,
  WAREHOUSE_TYPES,
} = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, status, warehouse } = req.query;
  const query = {};
  if (search) query.code = { $regex: search, $options: "i" };
  if (status) query.status = status;
  if (warehouse) query.warehouse = warehouse;

  const orders = await ProductionOrder.find(query)
    .populate("warehouse", "name code type")
    .populate("workshop", "name code address phone")
    .populate("finishedProducts.product", "name code unit")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username")
    .populate("confirmedBy", "fullName username")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await ProductionOrder.countDocuments(query);
  return successResponse(res, {
    orders,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findById(req.params.id)
    .populate("warehouse", "name code type")
    .populate("workshop", "name code address phone")
    .populate("finishedProducts.product", "name code unit price")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username")
    .populate("confirmedBy", "fullName username");
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, order);
});

const create = asyncHandler(async (req, res) => {
  const Warehouse = require("../models/Warehouse");

  // Kiểm tra quyền: Chỉ ADMIN và DIRECTOR được tạo lệnh sản xuất
  if (
    ![USER_ROLES.ADMIN, USER_ROLES.DIRECTOR].includes(
      req.user.role
    )
  ) {
    return errorResponse(
      res,
      "Chỉ Admin hoặc Ban giám đốc mới có quyền tạo lệnh sản xuất",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Không yêu cầu warehouse vì có thể xuất từ nhiều kho
  // Bỏ phần kiểm tra warehouse

  // Validate finishedProducts
  if (
    !req.body.finishedProducts ||
    !Array.isArray(req.body.finishedProducts) ||
    req.body.finishedProducts.length === 0
  ) {
    return errorResponse(
      res,
      "Phải có ít nhất 1 thành phẩm",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Chuẩn bị dữ liệu
  // Không cần duyệt nữa, set trực tiếp là APPROVED
  const orderData = {
    ...req.body,
    createdBy: req.user.id,
    status: PRODUCTION_ORDER_STATUS.APPROVED, // Tự động approved vì do ADMIN/DIRECTOR tạo
    approvedBy: req.user.id,
    approvedDate: new Date(),
  };
  
  // Xóa warehouse nếu có (không cần thiết)
  if (orderData.warehouse === "" || orderData.warehouse === null || orderData.warehouse === undefined) {
    delete orderData.warehouse;
  }

  // Convert date strings to Date objects
  if (orderData.orderDate && typeof orderData.orderDate === "string") {
    orderData.orderDate = new Date(orderData.orderDate);
  }
  if (orderData.expectedDate && typeof orderData.expectedDate === "string") {
    orderData.expectedDate = new Date(orderData.expectedDate);
  }

  // Đảm bảo finishedProducts có amount được tính
  if (orderData.finishedProducts && orderData.finishedProducts.length > 0) {
    orderData.finishedProducts = orderData.finishedProducts.map((item) => ({
      ...item,
      amount: item.amount || item.quantity * item.price,
    }));
    // Tính totalAmount nếu chưa có
    if (!orderData.totalAmount) {
      orderData.totalAmount = orderData.finishedProducts.reduce(
        (sum, item) => sum + (item.amount || 0),
        0
      );
    }
  } else {
    orderData.totalAmount = 0;
  }

  const order = await ProductionOrder.create(orderData);

  const populated = await ProductionOrder.findById(order._id)
    .populate("warehouse", "name code type")
    .populate("workshop", "name code address phone")
    .populate("finishedProducts.product", "name code unit price")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username");

  return createdResponse(res, populated);
});

const update = asyncHandler(async (req, res) => {
  const oldOrder = await ProductionOrder.findById(req.params.id);
  if (!oldOrder) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Chỉ Admin mới được chỉnh sửa khi đã được duyệt hoặc đang sản xuất
  if (
    (oldOrder.status === PRODUCTION_ORDER_STATUS.APPROVED ||
      oldOrder.status === PRODUCTION_ORDER_STATUS.IN_PROGRESS ||
      oldOrder.status === PRODUCTION_ORDER_STATUS.COMPLETED) &&
    req.user.role !== USER_ROLES.ADMIN
  ) {
    return errorResponse(
      res,
      "Chỉ Admin mới có quyền chỉnh sửa lệnh sản xuất đã được duyệt hoặc đang thực hiện",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Không yêu cầu warehouse nữa, bỏ phần kiểm tra

  // Chuẩn bị dữ liệu
  const orderData = { ...req.body };

  // Convert date strings to Date objects
  if (orderData.orderDate && typeof orderData.orderDate === "string") {
    orderData.orderDate = new Date(orderData.orderDate);
  }
  if (orderData.expectedDate && typeof orderData.expectedDate === "string") {
    orderData.expectedDate = new Date(orderData.expectedDate);
  }

  // Đảm bảo finishedProducts có amount được tính
  if (orderData.finishedProducts && orderData.finishedProducts.length > 0) {
    orderData.finishedProducts = orderData.finishedProducts.map((item) => ({
      ...item,
      amount: item.amount || item.quantity * item.price,
    }));
    // Tính totalAmount nếu chưa có
    if (!orderData.totalAmount) {
      orderData.totalAmount = orderData.finishedProducts.reduce(
        (sum, item) => sum + (item.amount || 0),
        0
      );
    }
  }

  const order = await ProductionOrder.findByIdAndUpdate(
    req.params.id,
    orderData,
    { new: true, runValidators: true }
  )
    .populate("warehouse", "name code type")
    .populate("workshop", "name code address phone")
    .populate("finishedProducts.product", "name code unit price")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username");

  return successResponse(res, order);
});

// Duyệt lệnh sản xuất (chỉ DIRECTOR hoặc ADMIN)
const approve = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findById(req.params.id);
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  if (
    order.status !== PRODUCTION_ORDER_STATUS.DRAFT &&
    order.status !== PRODUCTION_ORDER_STATUS.PENDING
  ) {
    return errorResponse(
      res,
      "Chỉ có thể duyệt lệnh sản xuất ở trạng thái Nháp hoặc Chờ duyệt",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Chỉ DIRECTOR hoặc ADMIN được duyệt
  if (![USER_ROLES.DIRECTOR, USER_ROLES.ADMIN].includes(req.user.role)) {
    return errorResponse(
      res,
      "Chỉ Ban giám đốc mới có quyền duyệt lệnh sản xuất",
      HTTP_STATUS.FORBIDDEN
    );
  }

  order.status = PRODUCTION_ORDER_STATUS.APPROVED;
  order.approvedBy = req.user.id;
  order.approvedDate = new Date();
  await order.save();

  const populated = await ProductionOrder.findById(order._id)
    .populate("warehouse", "name code type")
    .populate("workshop", "name code address phone")
    .populate("finishedProducts.product", "name code unit price")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username");

  return successResponse(res, populated, "Duyệt lệnh sản xuất thành công");
});

const deleteOrder = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findById(req.params.id);
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Không cho phép xóa khi đã được duyệt
  if (
    order.status === PRODUCTION_ORDER_STATUS.APPROVED ||
    order.status === PRODUCTION_ORDER_STATUS.IN_PROGRESS ||
    order.status === PRODUCTION_ORDER_STATUS.COMPLETED
  ) {
    return errorResponse(
      res,
      "Không thể xóa lệnh sản xuất đã được duyệt hoặc đang thực hiện",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  await order.deleteOne();
  return successResponse(res, null, "Xóa lệnh sản xuất thành công");
});

// Xác nhận lệnh sản xuất cho nhập kho thành phẩm
const confirmForFinishedProductInput = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findById(req.params.id);
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Chỉ có thể xác nhận khi lệnh đã được duyệt (APPROVED)
  if (order.status !== PRODUCTION_ORDER_STATUS.APPROVED) {
    return errorResponse(
      res,
      "Chỉ có thể xác nhận lệnh sản xuất đã được duyệt",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Kiểm tra quyền: ADMIN, DIRECTOR, hoặc MANAGER của kho thành phẩm
  const Warehouse = require("../models/Warehouse");
  let canConfirm = [USER_ROLES.ADMIN, USER_ROLES.DIRECTOR].includes(req.user.role);
  
  if (!canConfirm && req.user.role === USER_ROLES.MANAGER && req.user.warehouse) {
    const userWarehouse = await Warehouse.findById(req.user.warehouse);
    if (userWarehouse && userWarehouse.type === WAREHOUSE_TYPES.THANH_PHAM) {
      canConfirm = true;
    }
  }

  if (!canConfirm) {
    return errorResponse(
      res,
      "Bạn không có quyền xác nhận lệnh sản xuất cho nhập kho thành phẩm",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Nếu đã được xác nhận rồi thì không cần xác nhận lại
  if (order.confirmedForFinishedProductInput) {
    return errorResponse(
      res,
      "Lệnh sản xuất đã được xác nhận cho nhập kho thành phẩm",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  order.confirmedForFinishedProductInput = true;
  order.confirmedBy = req.user.id;
  order.confirmedDate = new Date();
  await order.save();

  const populated = await ProductionOrder.findById(order._id)
    .populate("warehouse", "name code type")
    .populate("workshop", "name code address phone")
    .populate("finishedProducts.product", "name code unit price")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username")
    .populate("confirmedBy", "fullName username");

  return successResponse(
    res,
    populated,
    "Xác nhận lệnh sản xuất cho nhập kho thành phẩm thành công"
  );
});

// Lấy danh sách phiếu xuất liên quan đến lệnh sản xuất
const getRelatedGoodsIssues = asyncHandler(async (req, res) => {
  const GoodsIssue = require("../models/GoodsIssue");
  
  const order = await ProductionOrder.findById(req.params.id);
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Lấy tất cả phiếu xuất có productionOrder trùng với lệnh sản xuất này
  const goodsIssues = await GoodsIssue.find({
    productionOrder: order._id,
    issueType: "PRODUCTION",
  })
    .populate("warehouse", "name code type")
    .populate("items.product", "name code unit")
    .populate("createdBy", "fullName username")
    .sort({ issueDate: -1 });

  return successResponse(res, {
    order: {
      _id: order._id,
      code: order.code,
    },
    goodsIssues,
  });
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteOrder,
  approve,
  confirmForFinishedProductInput,
  getRelatedGoodsIssues,
};
