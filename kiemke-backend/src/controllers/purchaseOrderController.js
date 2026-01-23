const {
  PurchaseOrder,
  Supplier,
  Agent,
  Warehouse,
  User,
  Product,
} = require("../models");
const { Op } = require("sequelize");
const { generatePurchaseOrderCode } = require("../utils/generateCode");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

// Helper function để populate items.product
const populateItemsProduct = async (items) => {
  if (!items || !Array.isArray(items)) return items;
  
  const productIds = items
    .map((item) => item.product || item.productId)
    .filter(Boolean);
  
  if (productIds.length === 0) return items;
  
  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds } },
    attributes: ["id", "name", "code", "unit", "price"],
  });
  
  const productMap = {};
  products.forEach((p) => {
    productMap[p.id] = p;
  });
  
  return items.map((item) => ({
    ...item,
    product: productMap[item.product || item.productId] || null,
  }));
};

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, status, supplier } = req.query;
  const where = {};
  
  if (search) {
    where.code = { [Op.like]: `%${search}%` };
  }
  if (status) where.status = status;
  if (supplier) where.supplierId = supplier;

  const offset = (page - 1) * limit;
  const { count, rows: orders } = await PurchaseOrder.findAndCountAll({
    where,
    include: [
      {
        model: Supplier,
        as: "supplier",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Warehouse,
        as: "sourceWarehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["id", "fullName", "username"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  // Populate items.product cho từng order
  const ordersWithProducts = await Promise.all(
    orders.map(async (order) => {
      const orderData = order.toJSON();
      orderData.items = await populateItemsProduct(orderData.items);
      return orderData;
    })
  );

  return successResponse(res, {
    orders: ordersWithProducts,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findByPk(req.params.id, {
    include: [
      {
        model: Supplier,
        as: "supplier",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Warehouse,
        as: "sourceWarehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["id", "fullName", "username"],
      },
      {
        model: User,
        as: "approvedBy",
        attributes: ["id", "fullName", "username"],
        required: false,
      },
    ],
  });
  
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }
  
  const orderData = order.toJSON();
  orderData.items = await populateItemsProduct(orderData.items);
  
  return successResponse(res, orderData);
});

const create = asyncHandler(async (req, res) => {
  // Chuẩn bị dữ liệu và map các field từ frontend (MongoDB style) sang Sequelize (MySQL style)
  const orderData = {
    ...req.body,
    createdById: req.user.id,
    status: req.body.status || "PENDING",
  };

  // Tự động tạo code nếu không có hoặc rỗng
  if (!orderData.code || (typeof orderData.code === "string" && orderData.code.trim() === "")) {
    delete orderData.code;
    orderData.code = await generatePurchaseOrderCode(PurchaseOrder);
  }

  // Map các field từ frontend sang backend
  if (req.body.supplier && !orderData.supplierId) {
    orderData.supplierId = req.body.supplier;
  }
  if (req.body.warehouse && !orderData.warehouseId) {
    orderData.warehouseId = req.body.warehouse;
  }
  if (req.body.agent && !orderData.agentId) {
    orderData.agentId = req.body.agent;
  }
  if (req.body.sourceWarehouse && !orderData.sourceWarehouseId) {
    orderData.sourceWarehouseId = req.body.sourceWarehouse;
  }

  // Convert date strings to Date objects
  if (orderData.orderDate && typeof orderData.orderDate === "string") {
    orderData.orderDate = new Date(orderData.orderDate);
  }
  if (orderData.expectedDate && typeof orderData.expectedDate === "string") {
    orderData.expectedDate = new Date(orderData.expectedDate);
  }

  // Validate: phải có supplier hoặc agent tùy theo orderType
  if (orderData.orderType === "SUPPLIER" && !orderData.supplierId) {
    return errorResponse(
      res,
      "Đơn hàng từ nhà cung cấp phải có nhà cung cấp",
      HTTP_STATUS.BAD_REQUEST
    );
  }
  if (orderData.orderType === "AGENT" && !orderData.agentId) {
    return errorResponse(
      res,
      "Đơn hàng từ đại lý phải có đại lý",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Validate items
  if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
    return errorResponse(res, "Phải có ít nhất 1 mặt hàng", HTTP_STATUS.BAD_REQUEST);
  }

  // Đảm bảo items có amount được tính
  if (orderData.items && orderData.items.length > 0) {
    orderData.items = orderData.items.map((item) => ({
      ...item,
      amount: item.amount || item.quantity * item.price,
    }));
    // Tính totalAmount nếu chưa có
    if (!orderData.totalAmount) {
      orderData.totalAmount = orderData.items.reduce(
        (sum, item) => sum + (item.amount || 0),
        0
      );
    }
  } else {
    orderData.totalAmount = 0;
  }

  // Xử lý các trường rỗng
  if (orderData.supplierId === "" || orderData.supplierId === null) {
    orderData.supplierId = null;
  }
  if (orderData.agentId === "" || orderData.agentId === null) {
    orderData.agentId = null;
  }
  if (orderData.sourceWarehouseId === "" || orderData.sourceWarehouseId === null) {
    orderData.sourceWarehouseId = null;
  }

  const order = await PurchaseOrder.create(orderData);
  
  const populated = await PurchaseOrder.findByPk(order.id, {
    include: [
      {
        model: Supplier,
        as: "supplier",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Warehouse,
        as: "sourceWarehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["id", "fullName", "username"],
      },
    ],
  });
  
  const populatedData = populated.toJSON();
  populatedData.items = await populateItemsProduct(populatedData.items);
  
  return createdResponse(res, populatedData);
});

const update = asyncHandler(async (req, res) => {
  // Chuẩn bị dữ liệu và map các field từ frontend (MongoDB style) sang Sequelize (MySQL style)
  const updateData = { ...req.body };

  // Map các field từ frontend sang backend
  if (req.body.supplier !== undefined) {
    updateData.supplierId = req.body.supplier || null;
  }
  if (req.body.warehouse !== undefined) {
    updateData.warehouseId = req.body.warehouse || null;
  }
  if (req.body.agent !== undefined) {
    updateData.agentId = req.body.agent || null;
  }
  if (req.body.sourceWarehouse !== undefined) {
    updateData.sourceWarehouseId = req.body.sourceWarehouse || null;
  }

  // Convert date strings to Date objects
  if (updateData.orderDate && typeof updateData.orderDate === "string") {
    updateData.orderDate = new Date(updateData.orderDate);
  }
  if (updateData.expectedDate && typeof updateData.expectedDate === "string") {
    updateData.expectedDate = new Date(updateData.expectedDate);
  }

  // Xử lý các trường rỗng
  if (updateData.supplierId === "" || updateData.supplierId === null) {
    updateData.supplierId = null;
  }
  if (updateData.agentId === "" || updateData.agentId === null) {
    updateData.agentId = null;
  }
  if (updateData.sourceWarehouseId === "" || updateData.sourceWarehouseId === null) {
    updateData.sourceWarehouseId = null;
  }

  // Đảm bảo items có amount được tính
  if (updateData.items && updateData.items.length > 0) {
    updateData.items = updateData.items.map((item) => ({
      ...item,
      amount: item.amount || item.quantity * item.price,
    }));
    // Tính totalAmount nếu chưa có
    if (!updateData.totalAmount) {
      updateData.totalAmount = updateData.items.reduce(
        (sum, item) => sum + (item.amount || 0),
        0
      );
    }
  }

  const order = await PurchaseOrder.findByPk(req.params.id);
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }

  // Phân quyền sửa: ADMIN được sửa mọi trạng thái; role khác chỉ sửa khi PENDING
  if (
    req.user?.role !== "ADMIN" &&
    order.status !== "PENDING"
  ) {
    return errorResponse(
      res,
      "Chỉ có thể chỉnh sửa đơn đặt hàng ở trạng thái 'Chờ xử lý'",
      HTTP_STATUS.FORBIDDEN
    );
  }

  await order.update(updateData);
  
  const updated = await PurchaseOrder.findByPk(order.id, {
    include: [
      {
        model: Supplier,
        as: "supplier",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Warehouse,
        as: "sourceWarehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["id", "fullName", "username"],
      },
      {
        model: User,
        as: "approvedBy",
        attributes: ["id", "fullName", "username"],
        required: false,
      },
    ],
  });
  
  const updatedData = updated.toJSON();
  updatedData.items = await populateItemsProduct(updatedData.items);
  
  return successResponse(res, updatedData);
});

const deleteOrder = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findByPk(req.params.id);
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }

  // Phân quyền xóa: ADMIN được xóa mọi trạng thái; role khác chỉ xóa khi PENDING
  if (
    req.user?.role !== "ADMIN" &&
    order.status !== "PENDING"
  ) {
    return errorResponse(
      res,
      "Chỉ có thể xóa đơn đặt hàng ở trạng thái 'Chờ xử lý'",
      HTTP_STATUS.FORBIDDEN
    );
  }
  await order.destroy();
  return successResponse(res, null, "Xóa đơn đặt hàng thành công");
});

const approve = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findByPk(req.params.id);
  if (!order) {
    return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
  }

  // Chỉ duyệt được khi status là PENDING (hoặc DRAFT cho dữ liệu cũ)
  if (order.status !== "PENDING" && order.status !== "DRAFT") {
    return errorResponse(
      res,
      "Chỉ có thể duyệt đơn đặt hàng ở trạng thái 'Chờ xử lý'",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Cập nhật status và approvedBy
  await order.update({
    status: "APPROVED",
    approvedById: req.user.id,
    approvedDate: new Date(),
  });

  const populated = await PurchaseOrder.findByPk(order.id, {
    include: [
      {
        model: Supplier,
        as: "supplier",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Warehouse,
        as: "sourceWarehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["id", "fullName", "username"],
      },
      {
        model: User,
        as: "approvedBy",
        attributes: ["id", "fullName", "username"],
        required: false,
      },
    ],
  });
  
  const populatedData = populated.toJSON();
  populatedData.items = await populateItemsProduct(populatedData.items);

  return successResponse(res, populatedData, "Duyệt đơn đặt hàng thành công");
});

module.exports = { getAll, getById, create, update, delete: deleteOrder, approve };
