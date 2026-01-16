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
    .populate("approvedBy", "fullName username");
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

  // Kiểm tra quyền: Chỉ SUPPLY, MANAGER, ADMIN được tạo lệnh sản xuất
  if (
    ![USER_ROLES.SUPPLY, USER_ROLES.MANAGER, USER_ROLES.ADMIN].includes(
      req.user.role
    )
  ) {
    return errorResponse(
      res,
      "Chỉ Phòng cung ứng hoặc Người quản lý kho mới có quyền tạo lệnh sản xuất",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Kiểm tra kho phải là kho thành phẩm
  if (req.body.warehouse) {
    const warehouse = await Warehouse.findById(req.body.warehouse);
    if (!warehouse) {
      return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
    }
    if (
      ![
        WAREHOUSE_TYPES.NGUYEN_LIEU,
        WAREHOUSE_TYPES.NHIEN_LIEU,
        WAREHOUSE_TYPES.PHU_TUNG,
      ].includes(warehouse.type)
    ) {
      return errorResponse(
        res,
        "Lệnh sản xuất chỉ áp dụng cho kho nguyên liệu, nhiên liệu hoặc phụ tùng",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }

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
  const orderData = {
    ...req.body,
    createdBy: req.user.id,
    status: req.body.status || PRODUCTION_ORDER_STATUS.DRAFT,
  };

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

  // Không cho phép chỉnh sửa khi đã được duyệt hoặc đang sản xuất
  if (
    oldOrder.status === PRODUCTION_ORDER_STATUS.APPROVED ||
    oldOrder.status === PRODUCTION_ORDER_STATUS.IN_PROGRESS ||
    oldOrder.status === PRODUCTION_ORDER_STATUS.COMPLETED
  ) {
    return errorResponse(
      res,
      "Không thể chỉnh sửa lệnh sản xuất đã được duyệt hoặc đang thực hiện",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Kiểm tra kho phải là kho nguyên liệu, nhiên liệu hoặc phụ tùng nếu có thay đổi warehouse
  if (req.body.warehouse) {
    const Warehouse = require("../models/Warehouse");
    const warehouse = await Warehouse.findById(req.body.warehouse);
    if (!warehouse) {
      return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
    }
    if (
      ![
        WAREHOUSE_TYPES.NGUYEN_LIEU,
        WAREHOUSE_TYPES.NHIEN_LIEU,
        WAREHOUSE_TYPES.PHU_TUNG,
      ].includes(warehouse.type)
    ) {
      return errorResponse(
        res,
        "Lệnh sản xuất chỉ áp dụng cho kho nguyên liệu, nhiên liệu hoặc phụ tùng",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }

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

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteOrder,
  approve,
};
