const {
  ProductionOrder,
  Warehouse,
  Workshop,
  User,
  Product,
  GoodsIssue,
} = require("../models");
const { generateProductionOrderCode } = require("../utils/generateCode");
const { Op } = require("sequelize");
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

// Helper function để populate finishedProducts.product
const populateFinishedProducts = async (finishedProducts) => {
  if (!finishedProducts || !Array.isArray(finishedProducts)) return finishedProducts;
  
  const productIds = finishedProducts
    .map((item) => item.product || item.productId)
    .filter(Boolean);
  
  if (productIds.length === 0) return finishedProducts;
  
  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds } },
    attributes: ["id", "name", "code", "unit", "price"],
  });
  
  const productMap = {};
  products.forEach((p) => {
    productMap[p.id] = p;
  });
  
  return finishedProducts.map((item) => ({
    ...item,
    product: productMap[item.product || item.productId] || null,
  }));
};

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, status, warehouse } = req.query;
  const where = {};
  
  if (search) {
    where.code = { [Op.like]: `%${search}%` };
  }
  if (status) where.status = status;
  if (warehouse) where.warehouseId = warehouse;

  const offset = (page - 1) * limit;
  const { count, rows: orders } = await ProductionOrder.findAndCountAll({
    where,
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["id", "name", "code", "address", "phone"],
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
      {
        model: User,
        as: "confirmedBy",
        attributes: ["id", "fullName", "username"],
        required: false,
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  // Populate finishedProducts.product cho từng order
  const ordersWithProducts = await Promise.all(
    orders.map(async (order) => {
      const orderData = order.toJSON();
      orderData.finishedProducts = await populateFinishedProducts(orderData.finishedProducts);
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
  const order = await ProductionOrder.findByPk(req.params.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["id", "name", "code", "address", "phone"],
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
      {
        model: User,
        as: "confirmedBy",
        attributes: ["id", "fullName", "username"],
        required: false,
      },
    ],
  });
  
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }
  
  const orderData = order.toJSON();
  orderData.finishedProducts = await populateFinishedProducts(orderData.finishedProducts);
  
  return successResponse(res, orderData);
});

const create = asyncHandler(async (req, res) => {
  // Kiểm tra quyền: Chỉ ADMIN và DIRECTOR được tạo lệnh sản xuất
  if (
    ![USER_ROLES.ADMIN, USER_ROLES.DIRECTOR].includes(req.user.role)
  ) {
    return errorResponse(
      res,
      "Chỉ Admin hoặc Ban giám đốc mới có quyền tạo lệnh sản xuất",
      HTTP_STATUS.FORBIDDEN
    );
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
    createdById: req.user.id,
    status: PRODUCTION_ORDER_STATUS.APPROVED, // Tự động approved vì do ADMIN/DIRECTOR tạo
    approvedById: req.user.id,
    approvedDate: new Date(),
  };

  // Tự động tạo code nếu không có hoặc rỗng
  if (!orderData.code || (typeof orderData.code === "string" && orderData.code.trim() === "")) {
    delete orderData.code;
    orderData.code = await generateProductionOrderCode(ProductionOrder);
  }

  // Map workshop/workshopId từ payload
  if (orderData.workshop !== undefined) {
    orderData.workshopId = orderData.workshop;
    delete orderData.workshop;
  }
  if (orderData.workshopId === "" || orderData.workshopId === null || orderData.workshopId === undefined) {
    return errorResponse(res, "Phân xưởng/đơn vị sản xuất là bắt buộc", HTTP_STATUS.BAD_REQUEST);
  }
  
  // Xử lý warehouseId
  if (orderData.warehouseId === "" || orderData.warehouseId === null || orderData.warehouseId === undefined) {
    orderData.warehouseId = null;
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

  const populated = await ProductionOrder.findByPk(order.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["id", "name", "code", "address", "phone"],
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
  populatedData.finishedProducts = await populateFinishedProducts(populatedData.finishedProducts);

  return createdResponse(res, populatedData);
});

const update = asyncHandler(async (req, res) => {
  const oldOrder = await ProductionOrder.findByPk(req.params.id);
  if (!oldOrder) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Chỉ Admin và Ban giám đốc mới được chỉnh sửa khi đã được duyệt hoặc hoàn thành
  if (
    (oldOrder.status === PRODUCTION_ORDER_STATUS.APPROVED ||
      oldOrder.status === PRODUCTION_ORDER_STATUS.COMPLETED) &&
    ![USER_ROLES.ADMIN, USER_ROLES.DIRECTOR].includes(req.user.role)
  ) {
    return errorResponse(
      res,
      "Chỉ Admin hoặc Ban giám đốc mới có quyền chỉnh sửa lệnh sản xuất đã được duyệt hoặc hoàn thành",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Chuẩn bị dữ liệu
  const orderData = { ...req.body };

  // Chỉ cho phép 3 trạng thái: PENDING, APPROVED, COMPLETED
  if (orderData.status) {
    const allowedStatuses = ["PENDING", "APPROVED", "COMPLETED"];
    if (!allowedStatuses.includes(orderData.status)) {
      delete orderData.status; // giữ nguyên trạng thái cũ nếu gửi lên không hợp lệ
    }
  }

  // Map workshop/workshopId từ payload
  if (orderData.workshop !== undefined) {
    orderData.workshopId = orderData.workshop;
    delete orderData.workshop;
  }
  if (orderData.workshopId === "" || orderData.workshopId === null || orderData.workshopId === undefined) {
    return errorResponse(res, "Phân xưởng/đơn vị sản xuất là bắt buộc", HTTP_STATUS.BAD_REQUEST);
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
  }

  await oldOrder.update(orderData);

  const updated = await ProductionOrder.findByPk(oldOrder.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["id", "name", "code", "address", "phone"],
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
  updatedData.finishedProducts = await populateFinishedProducts(updatedData.finishedProducts);

  return successResponse(res, updatedData);
});

// Duyệt lệnh sản xuất (chỉ DIRECTOR hoặc ADMIN)
const approve = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findByPk(req.params.id);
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

  await order.update({
    status: PRODUCTION_ORDER_STATUS.APPROVED,
    approvedById: req.user.id,
    approvedDate: new Date(),
  });

  const populated = await ProductionOrder.findByPk(order.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["name", "code", "address", "phone"],
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName", "username"],
      },
      {
        model: User,
        as: "approvedBy",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
  });
  
  const populatedData = populated.toJSON();
  populatedData.finishedProducts = await populateFinishedProducts(populatedData.finishedProducts);

  return successResponse(res, populatedData, "Duyệt lệnh sản xuất thành công");
});

const deleteOrder = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findByPk(req.params.id);
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Không cho phép xóa khi đã được duyệt hoặc hoàn thành (trừ ADMIN và Ban giám đốc)
  if (
    (order.status === PRODUCTION_ORDER_STATUS.APPROVED ||
      order.status === PRODUCTION_ORDER_STATUS.COMPLETED) &&
    ![USER_ROLES.ADMIN, USER_ROLES.DIRECTOR].includes(req.user.role)
  ) {
    return errorResponse(
      res,
      "Không thể xóa lệnh sản xuất đã được duyệt hoặc hoàn thành",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  await order.destroy();
  return successResponse(res, null, "Xóa lệnh sản xuất thành công");
});

// Xác nhận lệnh sản xuất cho nhập kho thành phẩm
const confirmForFinishedProductInput = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findByPk(req.params.id);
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
  let canConfirm = [USER_ROLES.ADMIN, USER_ROLES.DIRECTOR].includes(req.user.role);
  
  if (!canConfirm && req.user.role === USER_ROLES.MANAGER && req.user.warehouseId) {
    const userWarehouse = await Warehouse.findByPk(req.user.warehouseId);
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

  await order.update({
    confirmedForFinishedProductInput: true,
    confirmedById: req.user.id,
    confirmedDate: new Date(),
  });

  const populated = await ProductionOrder.findByPk(order.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["name", "code", "address", "phone"],
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName", "username"],
      },
      {
        model: User,
        as: "approvedBy",
        attributes: ["fullName", "username"],
        required: false,
      },
      {
        model: User,
        as: "confirmedBy",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
  });
  
  const populatedData = populated.toJSON();
  populatedData.finishedProducts = await populateFinishedProducts(populatedData.finishedProducts);

  return successResponse(
    res,
    populatedData,
    "Xác nhận lệnh sản xuất cho nhập kho thành phẩm thành công"
  );
});

// Lấy danh sách phiếu xuất liên quan đến lệnh sản xuất
const getRelatedGoodsIssues = asyncHandler(async (req, res) => {
  const order = await ProductionOrder.findByPk(req.params.id);
  if (!order) {
    return errorResponse(
      res,
      "Không tìm thấy lệnh sản xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Lấy tất cả phiếu xuất có productionOrderId trùng với lệnh sản xuất này
  const goodsIssues = await GoodsIssue.findAll({
    where: {
      productionOrderId: order.id,
      issueType: "PRODUCTION",
    },
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName", "username"],
      },
    ],
    order: [["issueDate", "DESC"]],
  });

  // Populate items.product cho từng goods issue
  const goodsIssuesWithProducts = await Promise.all(
    goodsIssues.map(async (issue) => {
      const issueData = issue.toJSON();
      // Helper function tương tự như trong purchaseOrderController
      if (issueData.items && Array.isArray(issueData.items)) {
        const productIds = issueData.items
          .map((item) => item.product || item.productId)
          .filter(Boolean);
        
        if (productIds.length > 0) {
          const products = await Product.findAll({
            where: { id: { [Op.in]: productIds } },
            attributes: ["id", "name", "code", "unit"],
          });
          
          const productMap = {};
          products.forEach((p) => {
            productMap[p.id] = p;
          });
          
          issueData.items = issueData.items.map((item) => ({
            ...item,
            product: productMap[item.product || item.productId] || null,
          }));
        }
      }
      return issueData;
    })
  );

  return successResponse(res, {
    order: {
      id: order.id,
      code: order.code,
    },
    goodsIssues: goodsIssuesWithProducts,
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
