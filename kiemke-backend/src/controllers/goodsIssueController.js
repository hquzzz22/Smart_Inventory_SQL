const {
  GoodsIssue,
  InventoryCard,
  Product,
  Warehouse,
  Agent,
  ProductionOrder,
  User,
} = require("../models");
const { generateGoodsIssueCode } = require("../utils/generateCode");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const {
  HTTP_STATUS,
  TRANSACTION_TYPES,
  GOODS_ISSUE_STATUS,
  USER_ROLES,
  WAREHOUSE_TYPES,
} = require("../config/constant");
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
    attributes: ["id", "name", "code", "unit"],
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

const resolveProductId = (item) => {
  if (!item) return null;
  if (item.productId) return item.productId;
  if (item.product && typeof item.product === "object") {
    return item.product.id || item.product._id || null;
  }
  return item.product || null;
};

// Tìm sản phẩm từ item bằng id hoặc code (fallback cho dữ liệu cũ lưu object/string)
const findProductFromItem = async (item) => {
  const id = resolveProductId(item);
  if (id) {
    const byId = await Product.findByPk(id);
    if (byId) return byId;
  }

  const code =
    (item?.product && item.product.code) ||
    item?.code ||
    (typeof item?.product === "string" ? item.product : null);
  if (code) {
    const byCode = await Product.findOne({ where: { code } });
    if (byCode) return byCode;
  }

  return null;
};

// Chuẩn hóa items: đảm bảo có productId/product là ID, fallback tìm theo code, cập nhật lại issue nếu bổ sung được
const normalizeIssueItemsProducts = async (issue) => {
  // items có thể bị lưu sai kiểu (string JSON) từ dữ liệu cũ -> parse về array
  let items = issue.items;
  if (typeof items === "string") {
    try {
      const parsed = JSON.parse(items);
      items = parsed;
    } catch {
      items = [];
    }
  }

  if (!items || !Array.isArray(items)) {
    return { items: [], missing: [] };
  }

  const normalized = [];
  const missing = [];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const product = await findProductFromItem(item);
    if (!product) {
      missing.push(idx);
      normalized.push(item);
      continue;
    }
    normalized.push({
      ...item,
      product: product.id,
      productId: product.id,
    });
  }

  // Nếu có sản phẩm tìm được, cập nhật issue.items để các lần sau không phải normalize lại
  if (missing.length < items.length) {
    await issue.update({ items: normalized });
  }

  return { items: normalized, missing };
};

const getAll = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search,
    status,
    warehouse,
    issueType,
    fromDate,
    toDate,
  } = req.query;
  const where = {};

  if (status) where.status = status;
  if (warehouse) where.warehouseId = warehouse;
  if (issueType) where.issueType = issueType;

  // Filter theo khoảng ngày xuất
  if (fromDate || toDate) {
    where.issueDate = {};
    if (fromDate) where.issueDate[Op.gte] = new Date(fromDate);
    if (toDate) where.issueDate[Op.lte] = new Date(toDate);
  }

  // Filter theo quyền:
  // - SALES chỉ thấy phiếu loại SALE
  // - MANAGER và WAREHOUSE_KEEPER chỉ thấy phiếu của kho mình quản lý
  if (req.user.role === USER_ROLES.SALES) {
    where.issueType = "SALE";
  }

  if (
    req.user.role === USER_ROLES.MANAGER ||
    req.user.role === USER_ROLES.WAREHOUSE_KEEPER
  ) {
    const userWarehouseId =
      req.user.warehouseId ||
      (req.user.warehouse?.id ?? req.user.warehouse?._id ?? req.user.warehouse);

    if (userWarehouseId) {
      where.warehouseId = parseInt(userWarehouseId);
    } else {
      return successResponse(res, {
        issues: [],
        totalPages: 0,
        currentPage: parseInt(page),
        total: 0,
      });
    }
  }

  const offset = (page - 1) * limit;

  // Search (LIKE) trên các field chính + field từ include (Sequelize: $alias.field$)
  if (search && String(search).trim() !== "") {
    const q = String(search).trim();
    where[Op.or] = [
      { code: { [Op.like]: `%${q}%` } },
      { receiver: { [Op.like]: `%${q}%` } },
      { receiverPhone: { [Op.like]: `%${q}%` } },
      { contractNumber: { [Op.like]: `%${q}%` } },
      { salesOrder: { [Op.like]: `%${q}%` } },
      { "$warehouse.name$": { [Op.like]: `%${q}%` } },
      { "$warehouse.code$": { [Op.like]: `%${q}%` } },
      { "$agent.name$": { [Op.like]: `%${q}%` } },
      { "$agent.code$": { [Op.like]: `%${q}%` } },
      { "$productionOrder.code$": { [Op.like]: `%${q}%` } },
    ];
  }

  const { count, rows: issues } = await GoodsIssue.findAndCountAll({
    where,
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: ProductionOrder,
        as: "productionOrder",
        attributes: ["id", "code"],
        required: false,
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
        as: "keeper",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
    distinct: true,
    subQuery: false,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  // Populate items.product cho từng issue
  const issuesWithProducts = await Promise.all(
    issues.map(async (issue) => {
      const issueData = issue.toJSON();
      issueData.items = await populateItemsProduct(issueData.items);
      return issueData;
    })
  );

  return successResponse(res, {
    issues: issuesWithProducts,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const issue = await GoodsIssue.findByPk(req.params.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: ProductionOrder,
        as: "productionOrder",
        attributes: ["id", "code"],
        required: false,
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
        as: "keeper",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
  });
  
  if (!issue) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }
  
  const issueData = issue.toJSON();
  issueData.items = await populateItemsProduct(issueData.items);
  
  return successResponse(res, issueData);
});

const create = asyncHandler(async (req, res) => {
  // Tự động tạo code nếu không có hoặc rỗng
  if (!req.body.code || (typeof req.body.code === "string" && req.body.code.trim() === "")) {
    try {
      req.body.code = await generateGoodsIssueCode(GoodsIssue);
    } catch (codeError) {
      console.error("Error generating goods issue code:", codeError);
      return errorResponse(
        res,
        "Lỗi khi tạo mã phiếu xuất tự động: " + codeError.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  }

  // Kiểm tra quyền tạo phiếu xuất theo loại kho
  if (req.body.warehouseId) {
    const warehouse = await Warehouse.findByPk(req.body.warehouseId);
    if (!warehouse) {
      return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
    }

    // Phân quyền tạo phiếu xuất:
    // - Người quản lý kho (MANAGER) có quyền lập tất cả phiếu nhập/xuất
    // - Kho thành phẩm: SALES hoặc MANAGER hoặc ADMIN (xuất theo lệnh phòng kinh doanh)
    // - Kho nguyên liệu, nhiên liệu, phụ tùng: SUPPLY hoặc MANAGER hoặc ADMIN (xuất theo lệnh sản xuất ban giám đốc)
    if (warehouse.type === WAREHOUSE_TYPES.THANH_PHAM) {
      // Kho thành phẩm - SALES hoặc MANAGER được tạo phiếu (xuất theo lệnh phòng kinh doanh)
      if (
        ![USER_ROLES.SALES, USER_ROLES.MANAGER, USER_ROLES.ADMIN].includes(
          req.user.role
        )
      ) {
        return errorResponse(
          res,
          "Chỉ Bộ phận kinh doanh hoặc Người quản lý kho mới có quyền lập phiếu xuất kho thành phẩm (theo lệnh phòng kinh doanh)",
          HTTP_STATUS.FORBIDDEN
        );
      }
      // Kho thành phẩm xuất theo lệnh phòng kinh doanh
      if (req.body.issueType === "SALE" && !req.body.salesOrder) {
        return errorResponse(
          res,
          "Phiếu xuất kho thành phẩm phải có lệnh từ phòng kinh doanh (số lệnh bán hàng)",
          HTTP_STATUS.BAD_REQUEST
        );
      }
      // Kho thành phẩm không xuất theo lệnh sản xuất
      if (req.body.issueType === "PRODUCTION") {
        return errorResponse(
          res,
          "Kho thành phẩm chỉ xuất theo lệnh phòng kinh doanh, không xuất theo lệnh sản xuất",
          HTTP_STATUS.BAD_REQUEST
        );
      }
    } else {
      // Kho nguyên liệu, nhiên liệu, phụ tùng - SUPPLY hoặc MANAGER được tạo phiếu (xuất theo lệnh sản xuất ban giám đốc)
      if (
        ![USER_ROLES.SUPPLY, USER_ROLES.MANAGER, USER_ROLES.ADMIN].includes(
          req.user.role
        )
      ) {
        return errorResponse(
          res,
          "Chỉ Phòng cung ứng hoặc Người quản lý kho mới có quyền lập phiếu xuất kho nguyên liệu, nhiên liệu và phụ tùng (theo lệnh sản xuất ban giám đốc)",
          HTTP_STATUS.FORBIDDEN
        );
      }
      // Kho nguyên liệu/nhiên liệu/phụ tùng xuất theo lệnh sản xuất ban giám đốc
      if (req.body.issueType === "PRODUCTION" && !req.body.productionOrderId) {
        return errorResponse(
          res,
          "Phiếu xuất kho nguyên liệu/nhiên liệu/phụ tùng phải có lệnh sản xuất từ ban giám đốc",
          HTTP_STATUS.BAD_REQUEST
        );
      }

      // Kiểm tra lệnh sản xuất có tồn tại và đã được duyệt không
      if (req.body.issueType === "PRODUCTION" && req.body.productionOrderId) {
        const productionOrder = await ProductionOrder.findByPk(
          req.body.productionOrderId
        );
        if (!productionOrder) {
          return errorResponse(
            res,
            "Không tìm thấy lệnh sản xuất",
            HTTP_STATUS.NOT_FOUND
          );
        }
        if (productionOrder.status !== "APPROVED") {
          return errorResponse(
            res,
            "Lệnh sản xuất phải được duyệt trước khi tạo phiếu xuất",
            HTTP_STATUS.BAD_REQUEST
          );
        }
      }
    }
  }

  // Validation: Mỗi phiếu xuất chỉ xuất cho một đối tượng nhận hàng
  if (req.body.issueType === "SALE") {
    // Xuất bán hàng - phải có agent hoặc receiver
    if (!req.body.agentId && !req.body.receiver) {
      return errorResponse(
        res,
        "Phiếu xuất bán hàng phải có đại lý hoặc thông tin người nhận",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  } else if (req.body.issueType === "PRODUCTION") {
    // Xuất sản xuất - phải có receiver (người nhận tại phân xưởng)
    if (!req.body.receiver) {
      return errorResponse(
        res,
        "Phiếu xuất sản xuất phải có thông tin người nhận",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }

  // Chuẩn bị dữ liệu
  const issueData = {
    ...req.body,
    createdById: req.user.id,
    // Mặc định chuyển sang PENDING để chờ duyệt
    status: req.body.status || GOODS_ISSUE_STATUS.PENDING,
  };

  // Xử lý các trường rỗng
  if (issueData.agentId === "" || issueData.agentId === null) {
    issueData.agentId = null;
  }
  if (issueData.productionOrderId === "" || issueData.productionOrderId === null) {
    issueData.productionOrderId = null;
  }

  // Đảm bảo items có amount được tính
  if (issueData.items && issueData.items.length > 0) {
    issueData.items = issueData.items.map((item) => {
      const productId = resolveProductId(item);
      return {
        ...item,
        product: productId,
        productId,
        amount: item.amount || item.quantity * item.price,
      };
    });
    // Tính totalAmount và finalAmount nếu chưa có
    if (!issueData.totalAmount) {
      issueData.totalAmount = issueData.items.reduce(
        (sum, item) => sum + (item.amount || 0),
        0
      );
    }
    if (!issueData.discountAmount) {
      issueData.discountAmount =
        issueData.totalAmount * ((issueData.discount || 0) / 100);
    }
    if (!issueData.finalAmount) {
      issueData.finalAmount = issueData.totalAmount - issueData.discountAmount;
    }
  } else {
    issueData.totalAmount = 0;
    issueData.discountAmount = 0;
    issueData.finalAmount = 0;
  }

  const issue = await GoodsIssue.create(issueData);

  // CHỈ cập nhật tồn kho khi status = COMPLETED (thủ kho đã thực hiện xuất)
  // Không cập nhật tồn kho khi tạo mới, chỉ khi thủ kho hoàn thành

  const populated = await GoodsIssue.findByPk(issue.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["name", "code"],
        required: false,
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
        as: "keeper",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
  });
  
  const populatedData = populated.toJSON();
  populatedData.items = await populateItemsProduct(populatedData.items);
  
  return createdResponse(res, populatedData);
});

const update = asyncHandler(async (req, res) => {
  const oldIssue = await GoodsIssue.findByPk(req.params.id);
  if (!oldIssue) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Chỉ Admin mới được chỉnh sửa khi đã hoàn thành
  if (
    oldIssue.status === GOODS_ISSUE_STATUS.COMPLETED &&
    req.user.role !== USER_ROLES.ADMIN
  ) {
    return errorResponse(
      res,
      "Chỉ Admin mới có quyền chỉnh sửa phiếu xuất đã hoàn thành",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Chuẩn bị dữ liệu update
  const updateData = { ...req.body };

  // Đảm bảo items có amount được tính
  if (updateData.items && updateData.items.length > 0) {
    updateData.items = updateData.items.map((item) => ({
      ...item,
      amount: item.amount || item.quantity * item.price,
    }));
    // Tính totalAmount và finalAmount nếu chưa có
    if (!updateData.totalAmount) {
      updateData.totalAmount = updateData.items.reduce(
        (sum, item) => sum + (item.amount || 0),
        0
      );
    }
    if (!updateData.discountAmount) {
      updateData.discountAmount =
        updateData.totalAmount * ((updateData.discount || 0) / 100);
    }
    if (!updateData.finalAmount) {
      updateData.finalAmount = updateData.totalAmount - updateData.discountAmount;
    }
  }

  await oldIssue.update(updateData);

  const issue = await GoodsIssue.findByPk(oldIssue.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["name", "code"],
        required: false,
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
        as: "keeper",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
  });

  // CHỈ cập nhật tồn kho khi chuyển sang COMPLETED (thủ kho thực hiện)
  const wasCompleted = oldIssue.status === GOODS_ISSUE_STATUS.COMPLETED;
  const isNowCompleted = issue.status === GOODS_ISSUE_STATUS.COMPLETED;

  if (!wasCompleted && isNowCompleted) {
    // Chuẩn hóa items để đảm bảo có productId trước khi xuất kho
    const { items: normalizedItems, missing } = await normalizeIssueItemsProducts(issue);
    if (missing.length > 0) {
      const idxList = missing.map((i) => `#${i + 1}`).join(", ");
      return errorResponse(
        res,
        `Dữ liệu phiếu xuất không hợp lệ: các mục ${idxList} thiếu mã sản phẩm hoặc sản phẩm không tồn tại`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Kiểm tra tồn kho trước khi xuất
    for (let idx = 0; idx < normalizedItems.length; idx++) {
      const item = normalizedItems[idx];
      const productId = item.product || item.productId;
      const product = await Product.findByPk(productId);
      if (!product) {
        return errorResponse(
          res,
          `Dữ liệu phiếu xuất không hợp lệ: mục #${idx + 1} thiếu mã sản phẩm hoặc sản phẩm không tồn tại`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
      if (parseFloat(product.currentStock) < parseFloat(item.quantity)) {
        return errorResponse(
          res,
          `Sản phẩm ${product.name} không đủ tồn kho. Tồn kho hiện tại: ${product.currentStock}, yêu cầu: ${item.quantity}`,
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const currentBalance = await InventoryCard.getCurrentBalance(
        productId,
        issue.warehouseId
      );

      if (currentBalance < parseFloat(item.quantity)) {
        return errorResponse(
          res,
          `Sản phẩm không đủ tồn kho trong thẻ kho. Tồn kho: ${currentBalance}, yêu cầu: ${item.quantity}`,
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const newBalance = currentBalance - parseFloat(item.quantity);

      await InventoryCard.create({
        productId,
        warehouseId: issue.warehouseId,
        transactionDate: issue.issueDate,
        transactionType: TRANSACTION_TYPES.ISSUE,
        referenceType: "GoodsIssue",
        referenceId: issue.id,
        referenceCode: issue.code,
        quantityIn: 0,
        quantityOut: item.quantity,
        balance: newBalance,
        price: item.price,
        note: `Xuất kho ${
          issue.issueType === "SALE" ? "bán hàng" : "sản xuất"
        }`,
        createdById: req.user.id,
      });

      await product.update({
        currentStock: parseFloat(product.currentStock) - parseFloat(item.quantity),
      });
    }

    // Cập nhật keeper nếu chưa có
    if (!issue.keeperId) {
      await issue.update({ keeperId: req.user.id });
    }
  }

  const issueData = issue.toJSON();
  issueData.items = await populateItemsProduct(issueData.items);

  return successResponse(res, issueData);
});

// Duyệt phiếu xuất (Phân quyền theo loại phiếu xuất)
const approve = asyncHandler(async (req, res) => {
  const issue = await GoodsIssue.findByPk(req.params.id);
  if (!issue) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  if (
    issue.status !== GOODS_ISSUE_STATUS.DRAFT &&
    issue.status !== GOODS_ISSUE_STATUS.PENDING
  ) {
    return errorResponse(
      res,
      "Chỉ có thể duyệt phiếu xuất ở trạng thái Nháp hoặc Chờ duyệt",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Phân quyền duyệt theo loại phiếu xuất
  if (issue.issueType === "PRODUCTION") {
    // Phiếu xuất sản xuất - chỉ DIRECTOR hoặc ADMIN duyệt
    if (![USER_ROLES.DIRECTOR, USER_ROLES.ADMIN].includes(req.user.role)) {
      return errorResponse(
        res,
        "Chỉ Ban giám đốc mới có quyền duyệt phiếu xuất sản xuất",
        HTTP_STATUS.FORBIDDEN
      );
    }
  } else if (issue.issueType === "SALE") {
    // Phiếu xuất bán hàng - MANAGER (quản lý kho thành phẩm), DIRECTOR, ADMIN duyệt
    let canApprove = [USER_ROLES.DIRECTOR, USER_ROLES.ADMIN].includes(req.user.role);
    
    // MANAGER chỉ được duyệt nếu là quản lý kho thành phẩm và phiếu thuộc kho đó
    if (req.user.role === USER_ROLES.MANAGER && req.user.warehouseId) {
      const userWarehouse = await Warehouse.findByPk(req.user.warehouseId);
      if (userWarehouse && userWarehouse.type === WAREHOUSE_TYPES.THANH_PHAM) {
        if (issue.warehouseId === req.user.warehouseId) {
          canApprove = true;
        }
      }
    }
    
    if (!canApprove) {
      return errorResponse(
        res,
        "Chỉ Quản lý kho thành phẩm, Ban giám đốc hoặc Admin mới có quyền duyệt phiếu xuất bán hàng",
        HTTP_STATUS.FORBIDDEN
      );
    }
  }

  // Chuẩn hóa items để đảm bảo có productId trước khi kiểm tồn và duyệt
  const { items: normalizedItems, missing } = await normalizeIssueItemsProducts(issue);
  if (missing.length > 0) {
    const idxList = missing.map((i) => `#${i + 1}`).join(", ");
    return errorResponse(
      res,
      `Dữ liệu phiếu xuất không hợp lệ: các mục ${idxList} thiếu mã sản phẩm hoặc sản phẩm không tồn tại`,
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Kiểm tra tồn kho trước khi duyệt
  for (let idx = 0; idx < normalizedItems.length; idx++) {
    const item = normalizedItems[idx];
    const product = await Product.findByPk(item.product);
    if (!product) {
      return errorResponse(
        res,
        `Dữ liệu phiếu xuất không hợp lệ: mục #${idx + 1} thiếu mã sản phẩm hoặc sản phẩm không tồn tại`,
        HTTP_STATUS.BAD_REQUEST
      );
    }
    if (parseFloat(product.currentStock) < parseFloat(item.quantity)) {
      return errorResponse(
        res,
        `Sản phẩm ${product.name} không đủ tồn kho. Tồn kho hiện tại: ${product.currentStock}, yêu cầu: ${item.quantity}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }

  await issue.update({
    status: GOODS_ISSUE_STATUS.APPROVED,
    approvedById: req.user.id,
    approvedDate: new Date(),
  });

  const populated = await GoodsIssue.findByPk(issue.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["name", "code"],
        required: false,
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
        as: "keeper",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
  });
  
  const populatedData = populated.toJSON();
  populatedData.items = await populateItemsProduct(populatedData.items);

  return successResponse(res, populatedData, "Duyệt phiếu xuất thành công");
});

// Hoàn thành phiếu xuất (Keeper thực hiện xuất kho)
const complete = asyncHandler(async (req, res) => {
  const issue = await GoodsIssue.findByPk(req.params.id);
  if (!issue) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  if (
    issue.status !== GOODS_ISSUE_STATUS.APPROVED &&
    issue.status !== GOODS_ISSUE_STATUS.IN_PROGRESS
  ) {
    return errorResponse(
      res,
      "Chỉ có thể hoàn thành phiếu xuất đã được duyệt",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Chuẩn hóa items, đảm bảo có productId trước khi xuất kho
  const { items: normalizedItems, missing } = await normalizeIssueItemsProducts(issue);
  if (missing.length > 0) {
    const idxList = missing.map((i) => `#${i + 1}`).join(", ");
    return errorResponse(
      res,
      `Dữ liệu phiếu xuất không hợp lệ: các mục ${idxList} thiếu mã sản phẩm hoặc sản phẩm không tồn tại`,
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Chỉ WAREHOUSE_KEEPER hoặc ADMIN mới có quyền hoàn thành phiếu xuất
  if (
    ![USER_ROLES.WAREHOUSE_KEEPER, USER_ROLES.ADMIN].includes(req.user.role)
  ) {
    return errorResponse(
      res,
      "Chỉ Thủ kho mới có quyền thực hiện xuất kho",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Kiểm tra thủ kho có phải là thủ kho của kho này không
  const warehouse = await Warehouse.findByPk(issue.warehouseId);
  if (warehouse && warehouse.keeperId) {
    if (
      warehouse.keeperId !== req.user.id &&
      req.user.role !== USER_ROLES.ADMIN
    ) {
      return errorResponse(
        res,
        "Bạn không phải là thủ kho của kho này. Chỉ thủ kho được phân công mới có quyền thực hiện xuất kho",
        HTTP_STATUS.FORBIDDEN
      );
    }
  }

  // Kiểm tra tồn kho trước khi xuất
  for (const item of normalizedItems) {
    let productId = item.product || item.productId;

    // Chuẩn hóa productId về integer nếu có thể
    if (productId && typeof productId === "object") {
      productId = productId.id || productId._id || productId.productId;
    }
    const parsedProductId = parseInt(productId);
    if (isNaN(parsedProductId)) {
      return errorResponse(
        res,
        `Dữ liệu phiếu xuất không hợp lệ: thiếu mã sản phẩm ở một mục`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const product = await Product.findByPk(parsedProductId);
    if (!product) {
      return errorResponse(
        res,
        `Không tìm thấy sản phẩm ${parsedProductId}`,
        HTTP_STATUS.NOT_FOUND
      );
    }
    if (parseFloat(product.currentStock) < parseFloat(item.quantity)) {
      return errorResponse(
        res,
        `Sản phẩm ${product.name} không đủ tồn kho. Tồn kho hiện tại: ${product.currentStock}, yêu cầu: ${item.quantity}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const currentBalance = await InventoryCard.getCurrentBalance(
      parsedProductId,
      issue.warehouseId
    );

    if (currentBalance < parseFloat(item.quantity)) {
      return errorResponse(
        res,
        `Sản phẩm không đủ tồn kho trong thẻ kho. Tồn kho: ${currentBalance}, yêu cầu: ${item.quantity}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const newBalance = currentBalance - parseFloat(item.quantity);

    await InventoryCard.create({
      productId: parsedProductId,
      warehouseId: issue.warehouseId,
      transactionDate: issue.issueDate,
      transactionType: TRANSACTION_TYPES.ISSUE,
      referenceType: "GoodsIssue",
      referenceId: issue.id,
      referenceCode: issue.code,
      quantityIn: 0,
      quantityOut: item.quantity,
      balance: newBalance,
      price: item.price,
      note: `Xuất kho ${issue.issueType === "SALE" ? "bán hàng" : "sản xuất"}`,
      createdById: req.user.id,
    });

    await product.update({
      currentStock: parseFloat(product.currentStock) - parseFloat(item.quantity),
    });
  }

  await issue.update({
    status: GOODS_ISSUE_STATUS.COMPLETED,
    keeperId: req.user.id,
  });

  const populated = await GoodsIssue.findByPk(issue.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Agent,
        as: "agent",
        attributes: ["name", "code"],
        required: false,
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
        as: "keeper",
        attributes: ["fullName", "username"],
        required: false,
      },
    ],
  });
  
  const populatedData = populated.toJSON();
  populatedData.items = await populateItemsProduct(populatedData.items);

  return successResponse(res, populatedData, "Hoàn thành phiếu xuất thành công");
});

const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await GoodsIssue.findByPk(req.params.id);
  if (!issue) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Nếu phiếu đã hoàn thành (COMPLETED), cần trả tồn kho về
  if (issue.status === GOODS_ISSUE_STATUS.COMPLETED) {
    // Xóa các InventoryCard liên quan
    await InventoryCard.destroy({
      where: {
        referenceType: "GoodsIssue",
        referenceId: issue.id,
      },
    });

    // Trả tồn kho về: tăng số lượng đã giảm khi xuất
    for (const item of issue.items) {
      const product = await Product.findByPk(item.product || item.productId);
      if (product) {
        await product.update({
          currentStock: parseFloat(product.currentStock) + parseFloat(item.quantity),
        });
      }
    }
  }

  await issue.destroy();
  return successResponse(res, null, "Xóa phiếu xuất thành công");
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteIssue,
  approve,
  complete,
};
