const {
  GoodsReceipt,
  InventoryCard,
  Product,
  Warehouse,
  Supplier,
  Workshop,
  PurchaseOrder,
  ProductionOrder,
  User,
} = require("../models");
const { generateGoodsReceiptCode } = require("../utils/generateCode");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const {
  HTTP_STATUS,
  TRANSACTION_TYPES,
  GOODS_RECEIPT_STATUS,
  USER_ROLES,
  WAREHOUSE_TYPES,
} = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

// Helper function để populate items.product
const populateItemsProduct = async (items) => {
  if (!items || !Array.isArray(items)) return items;
  
  // Lấy productId từ items (có thể là product hoặc productId, có thể là object hoặc ID)
  const productIds = items
    .map((item) => {
      let pid = item.productId || item.product;
      // Nếu là object, lấy ID
      if (pid && typeof pid === 'object') {
        pid = pid.id || pid._id || pid.productId;
      }
      return pid ? parseInt(pid) : null;
    })
    .filter(pid => pid && !isNaN(pid));
  
  if (productIds.length === 0) return items;
  
  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds } },
    attributes: ["id", "name", "code", "unit"],
  });
  
  const productMap = {};
  products.forEach((p) => {
    productMap[p.id] = p;
  });
  
  return items.map((item) => {
    // Lấy productId gốc để giữ lại
    let originalProductId = item.productId || item.product;
    if (originalProductId && typeof originalProductId === 'object') {
      originalProductId = originalProductId.id || originalProductId._id || originalProductId.productId;
    }
    originalProductId = originalProductId ? parseInt(originalProductId) : null;
    
    return {
      ...item,
      product: productMap[originalProductId] || null,
      productId: originalProductId || item.productId || item.product, // Giữ lại productId gốc
    };
  });
};

const getAll = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search,
    status,
    warehouse,
    sourceType,
    fromDate,
    toDate,
  } = req.query;
  const where = {};

  if (status) where.status = status;
  if (warehouse) where.warehouseId = warehouse;
  if (sourceType) where.sourceType = sourceType;

  // Filter theo khoảng ngày nhập
  if (fromDate || toDate) {
    where.receiptDate = {};
    if (fromDate) where.receiptDate[Op.gte] = new Date(fromDate);
    if (toDate) where.receiptDate[Op.lte] = new Date(toDate);
  }

  // Filter theo quyền: MANAGER và WAREHOUSE_KEEPER chỉ thấy phiếu của kho mình quản lý
  if (req.user.role === USER_ROLES.MANAGER || req.user.role === USER_ROLES.WAREHOUSE_KEEPER) {
    // Lấy warehouseId từ user (có thể là user.warehouseId hoặc từ warehouse object)
    const userWarehouseId = req.user.warehouseId || 
                           (req.user.warehouse?.id ?? req.user.warehouse?._id ?? req.user.warehouse);
    
    if (userWarehouseId) {
      where.warehouseId = parseInt(userWarehouseId);
    } else {
      // Nếu user không có kho được gán, trả về danh sách rỗng
      return successResponse(res, {
        receipts: [],
        totalPages: 0,
        currentPage: parseInt(page),
        total: 0,
      });
    }
  }
  // ADMIN và DIRECTOR thấy tất cả (không filter)

  const offset = (page - 1) * limit;

  // Search (LIKE) trên các field chính + field từ include (Sequelize: $alias.field$)
  if (search && String(search).trim() !== "") {
    const q = String(search).trim();
    where[Op.or] = [
      { code: { [Op.like]: `%${q}%` } },
      { deliveryPerson: { [Op.like]: `%${q}%` } },
      { deliveryUnit: { [Op.like]: `%${q}%` } },
      { contractNumber: { [Op.like]: `%${q}%` } },
      { "$warehouse.name$": { [Op.like]: `%${q}%` } },
      { "$warehouse.code$": { [Op.like]: `%${q}%` } },
      { "$supplier.name$": { [Op.like]: `%${q}%` } },
      { "$supplier.code$": { [Op.like]: `%${q}%` } },
      { "$workshop.name$": { [Op.like]: `%${q}%` } },
      { "$workshop.code$": { [Op.like]: `%${q}%` } },
      { "$purchaseOrder.code$": { [Op.like]: `%${q}%` } },
      { "$productionOrder.code$": { [Op.like]: `%${q}%` } },
    ];
  }

  const { count, rows: receipts } = await GoodsReceipt.findAndCountAll({
    where,
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Supplier,
        as: "supplier",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["id", "name", "code", "address", "phone"],
        required: false,
      },
      {
        model: PurchaseOrder,
        as: "purchaseOrder",
        attributes: ["id", "code"],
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
        as: "confirmedBy",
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

  // Populate items.product cho từng receipt
  const receiptsWithProducts = await Promise.all(
    receipts.map(async (receipt) => {
      const receiptData = receipt.toJSON();
      receiptData.items = await populateItemsProduct(receiptData.items);

      // Luôn tính lại tổng tiền từ items để hiển thị đúng (không phụ thuộc dữ liệu cũ)
      let safeItems = [];
      if (Array.isArray(receiptData.items)) {
        safeItems = receiptData.items;
      } else if (receiptData.items && typeof receiptData.items === 'string') {
        try {
          const parsed = JSON.parse(receiptData.items);
          safeItems = Array.isArray(parsed) ? parsed : [];
        } catch {
          safeItems = [];
        }
      }
      
      receiptData.totalAmount = safeItems.reduce((sum, item) => {
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.price) || 0;
        const amount = parseFloat(item.amount) || (qty * price) || 0;
        return sum + amount;
      }, 0);

      return receiptData;
    })
  );

  return successResponse(res, {
    receipts: receiptsWithProducts,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

const getById = asyncHandler(async (req, res) => {
  const receipt = await GoodsReceipt.findByPk(req.params.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["id", "name", "code", "type"],
      },
      {
        model: Supplier,
        as: "supplier",
        attributes: ["id", "name", "code"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["id", "name", "code", "address", "phone"],
        required: false,
      },
      {
        model: PurchaseOrder,
        as: "purchaseOrder",
        attributes: ["id", "code"],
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
        as: "confirmedBy",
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
  
  if (!receipt) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu nhập",
      HTTP_STATUS.NOT_FOUND
    );
  }
  
  const receiptData = receipt.toJSON();
  receiptData.items = await populateItemsProduct(receiptData.items);
  // Luôn tính lại tổng tiền từ items để hiển thị đúng
  let safeItems = [];
  if (Array.isArray(receiptData.items)) {
    safeItems = receiptData.items;
  } else if (receiptData.items && typeof receiptData.items === 'string') {
    try {
      const parsed = JSON.parse(receiptData.items);
      safeItems = Array.isArray(parsed) ? parsed : [];
    } catch {
      safeItems = [];
    }
  }
  
  receiptData.totalAmount = safeItems.reduce((sum, item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.price) || 0;
    const amount = parseFloat(item.amount) || (qty * price) || 0;
    return sum + amount;
  }, 0);
  
  return successResponse(res, receiptData);
});

const create = asyncHandler(async (req, res) => {
  // Kiểm tra quyền tạo phiếu nhập theo loại kho
  if (req.body.warehouseId) {
    const warehouse = await Warehouse.findByPk(req.body.warehouseId);
    if (!warehouse) {
      return errorResponse(res, "Không tìm thấy kho", HTTP_STATUS.NOT_FOUND);
    }

    // Phân quyền tạo phiếu nhập:
    // - Người quản lý kho (MANAGER) có quyền lập tất cả phiếu nhập/xuất
    // - Kho thành phẩm: SALES hoặc MANAGER hoặc ADMIN
    // - Kho nguyên liệu, nhiên liệu, phụ tùng: SUPPLY hoặc MANAGER hoặc ADMIN
    if (warehouse.type === WAREHOUSE_TYPES.THANH_PHAM) {
      // Kho thành phẩm - SALES hoặc MANAGER được tạo phiếu
      if (
        ![USER_ROLES.SALES, USER_ROLES.MANAGER, USER_ROLES.ADMIN].includes(
          req.user.role
        )
      ) {
        return errorResponse(
          res,
          "Chỉ Bộ phận kinh doanh hoặc Người quản lý kho mới có quyền lập phiếu nhập/xuất kho thành phẩm",
          HTTP_STATUS.FORBIDDEN
        );
      }
    } else {
      // Kho nguyên liệu, nhiên liệu, phụ tùng - SUPPLY hoặc MANAGER được tạo phiếu
      if (
        ![USER_ROLES.SUPPLY, USER_ROLES.MANAGER, USER_ROLES.ADMIN].includes(
          req.user.role
        )
      ) {
        return errorResponse(
          res,
          "Chỉ Phòng cung ứng hoặc Người quản lý kho mới có quyền lập phiếu nhập/xuất kho nguyên liệu, nhiên liệu và phụ tùng",
          HTTP_STATUS.FORBIDDEN
        );
      }
    }
  }

  // Validation: Mỗi phiếu nhập chỉ thuộc một nhà cung cấp HOẶC một phân xưởng (không cả hai)
  if (req.body.sourceType === "SUPPLIER") {
    if (!req.body.supplierId) {
      return errorResponse(
        res,
        "Phiếu nhập từ nhà cung cấp phải có thông tin nhà cung cấp",
        HTTP_STATUS.BAD_REQUEST
      );
    }
    if (req.body.workshopId) {
      return errorResponse(
        res,
        "Phiếu nhập không thể vừa có nhà cung cấp vừa có phân xưởng. Chỉ chọn một trong hai",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  } else if (req.body.sourceType === "WORKSHOP") {
    if (!req.body.workshopId) {
      return errorResponse(
        res,
        "Phiếu nhập từ phân xưởng phải có thông tin phân xưởng",
        HTTP_STATUS.BAD_REQUEST
      );
    }
    if (req.body.supplierId) {
      return errorResponse(
        res,
        "Phiếu nhập không thể vừa có nhà cung cấp vừa có phân xưởng. Chỉ chọn một trong hai",
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Đối với kho thành phẩm nhập từ phân xưởng: yêu cầu có lệnh sản xuất và kiểm tra nhà máy
    if (req.body.warehouseId) {
      const warehouseForValidation = await Warehouse.findByPk(
        req.body.warehouseId
      );
      if (
        warehouseForValidation &&
        warehouseForValidation.type === WAREHOUSE_TYPES.THANH_PHAM
      ) {
        // Yêu cầu phải có lệnh sản xuất khi nhập vào kho thành phẩm
        if (!req.body.productionOrderId) {
          return errorResponse(
            res,
            "Phiếu nhập kho thành phẩm phải có lệnh sản xuất",
            HTTP_STATUS.BAD_REQUEST
          );
        }
        if (!req.body.factoryInspection) {
          return errorResponse(
            res,
            "Phiếu nhập kho thành phẩm từ phân xưởng phải có kiểm tra nhà máy (thủ tục nội bộ)",
            HTTP_STATUS.BAD_REQUEST
          );
        }
        if (req.body.factoryInspection && !req.body.factoryInspector) {
          return errorResponse(
            res,
            "Phiếu nhập kho thành phẩm từ phân xưởng phải có thông tin người kiểm tra nhà máy",
            HTTP_STATUS.BAD_REQUEST
          );
        }
      }
    }
  }

  // Chuẩn bị dữ liệu
  const receiptData = {
    ...req.body,
    createdById: req.user.id,
    // Mặc định là PENDING khi tạo mới
    status: req.body.status || GOODS_RECEIPT_STATUS.PENDING,
  };

  // Chuẩn hóa receiptDate thành Date object
  if (receiptData.receiptDate) {
    if (typeof receiptData.receiptDate === 'string') {
      receiptData.receiptDate = new Date(receiptData.receiptDate);
      if (isNaN(receiptData.receiptDate.getTime())) {
        return errorResponse(
          res,
          "Ngày nhập không hợp lệ",
          HTTP_STATUS.BAD_REQUEST,
          [{ path: 'receiptDate', message: 'Ngày nhập không hợp lệ', value: req.body.receiptDate }]
        );
      }
    }
  }

  // Chuẩn hóa các ID thành INTEGER
  if (receiptData.warehouseId !== undefined && receiptData.warehouseId !== null && receiptData.warehouseId !== "") {
    receiptData.warehouseId = parseInt(receiptData.warehouseId);
    if (isNaN(receiptData.warehouseId)) {
      return errorResponse(
        res, 
        "ID kho không hợp lệ", 
        HTTP_STATUS.BAD_REQUEST,
        [{ path: 'warehouseId', message: 'ID kho không hợp lệ', value: req.body.warehouseId }]
      );
    }
  } else {
    return errorResponse(
      res,
      "Vui lòng chọn kho nhập",
      HTTP_STATUS.BAD_REQUEST,
      [{ path: 'warehouseId', message: 'Vui lòng chọn kho nhập', value: req.body.warehouseId }]
    );
  }
  if (receiptData.supplierId) {
    receiptData.supplierId = parseInt(receiptData.supplierId);
    if (isNaN(receiptData.supplierId)) {
      return errorResponse(res, "supplierId không hợp lệ", HTTP_STATUS.BAD_REQUEST);
    }
  }
  if (receiptData.workshopId) {
    receiptData.workshopId = parseInt(receiptData.workshopId);
    if (isNaN(receiptData.workshopId)) {
      return errorResponse(res, "workshopId không hợp lệ", HTTP_STATUS.BAD_REQUEST);
    }
  }
  if (receiptData.purchaseOrderId) {
    receiptData.purchaseOrderId = parseInt(receiptData.purchaseOrderId);
    if (isNaN(receiptData.purchaseOrderId)) {
      return errorResponse(res, "purchaseOrderId không hợp lệ", HTTP_STATUS.BAD_REQUEST);
    }

    // Ràng buộc: 1 đơn đặt hàng chỉ được dùng trong 1 phiếu nhập
    const existingByOrder = await GoodsReceipt.findOne({
      where: { purchaseOrderId: receiptData.purchaseOrderId },
    });
    if (existingByOrder) {
      return errorResponse(
        res,
        "Đơn đặt hàng này đã được sử dụng trong một phiếu nhập khác",
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Chỉ cho phép tạo phiếu nhập từ đơn đặt hàng đã duyệt và chưa nhận hàng
    const purchaseOrder = await PurchaseOrder.findByPk(receiptData.purchaseOrderId);
    if (!purchaseOrder) {
      return errorResponse(res, "Không tìm thấy đơn đặt hàng", HTTP_STATUS.NOT_FOUND);
    }
    if (purchaseOrder.status !== "APPROVED") {
      return errorResponse(
        res,
        "Chỉ có thể tạo phiếu nhập từ đơn đặt hàng ở trạng thái 'Đã duyệt'",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }
  if (receiptData.productionOrderId) {
    receiptData.productionOrderId = parseInt(receiptData.productionOrderId);
    if (isNaN(receiptData.productionOrderId)) {
      return errorResponse(res, "productionOrderId không hợp lệ", HTTP_STATUS.BAD_REQUEST);
    }
  }

  // Tự động tạo code nếu không có hoặc rỗng
  if (!receiptData.code || (typeof receiptData.code === 'string' && receiptData.code.trim() === "")) {
    try {
      receiptData.code = await generateGoodsReceiptCode(GoodsReceipt);
    } catch (codeError) {
      console.error("Error generating code:", codeError);
      return errorResponse(
        res,
        "Lỗi khi tạo mã phiếu nhập tự động: " + codeError.message,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }
  }

  // Xử lý các trường rỗng
  if (receiptData.purchaseOrderId === "" || receiptData.purchaseOrderId === null || receiptData.purchaseOrderId === undefined) {
    receiptData.purchaseOrderId = null;
  }
  if (receiptData.supplierId === "" || receiptData.supplierId === null || receiptData.supplierId === undefined) {
    receiptData.supplierId = null;
  }
  if (receiptData.productionOrderId === "" || receiptData.productionOrderId === null || receiptData.productionOrderId === undefined) {
    receiptData.productionOrderId = null;
  }

  // Xử lý workshopId
  if (receiptData.workshopId === "" || receiptData.workshopId === null || receiptData.workshopId === undefined) {
    receiptData.workshopId = null;
  }

  // Đảm bảo items có amount được tính và product là ID (không phải object)
  if (receiptData.items && Array.isArray(receiptData.items) && receiptData.items.length > 0) {
    receiptData.items = receiptData.items.map((item) => {
      // Lấy product ID từ item (có thể là object hoặc ID)
      let productId = item.productId || 
                     (item.product?.id || item.product?._id) || 
                     (typeof item.product === 'number' ? item.product : null) ||
                     (typeof item.product === 'string' ? item.product : null);
      
      // Chuẩn hóa productId thành INTEGER
      if (productId) {
        productId = parseInt(productId);
        if (isNaN(productId)) {
          throw new Error(`Product ID không hợp lệ: ${item.product}`);
        }
      }
      
      const quantity = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.price) || 0;
      const amount = parseFloat(item.amount) || (quantity * price);
      
      return {
        product: productId,
        productId: productId,
        quantity: quantity,
        price: price,
        amount: amount,
        note: item.note || null,
      };
    });
    // Tính totalAmount nếu chưa có
    if (!receiptData.totalAmount) {
      receiptData.totalAmount = receiptData.items.reduce(
        (sum, item) => sum + (parseFloat(item.amount) || 0),
        0
      );
    }
  } else {
    receiptData.totalAmount = 0;
  }

  // Log để debug
  console.log("Creating receipt with data:", JSON.stringify(receiptData, null, 2));
  console.log("Receipt data keys:", Object.keys(receiptData));
  console.log("Items:", receiptData.items);
  console.log("warehouseId:", receiptData.warehouseId, "Type:", typeof receiptData.warehouseId);
  console.log("workshopId:", receiptData.workshopId, "Type:", typeof receiptData.workshopId);
  console.log("productionOrderId:", receiptData.productionOrderId, "Type:", typeof receiptData.productionOrderId);

  let receipt;
  try {
    // Kiểm tra code đã tồn tại chưa
    if (receiptData.code) {
      const existingReceipt = await GoodsReceipt.findOne({
        where: { code: receiptData.code }
      });
      if (existingReceipt) {
        return errorResponse(
          res,
          `Mã phiếu nhập đã tồn tại: ${receiptData.code}`,
          HTTP_STATUS.BAD_REQUEST,
          [{ path: 'code', message: `Mã ${receiptData.code} đã tồn tại`, value: receiptData.code }]
        );
      }
    }
    
    receipt = await GoodsReceipt.create(receiptData);
  } catch (createError) {
    console.error("Error creating receipt:", createError);
    console.error("Error name:", createError.name);
    console.error("Error message:", createError.message);
    console.error("Receipt data:", receiptData);
    
    // Xử lý lỗi validation từ Sequelize
    if (createError.name === 'SequelizeValidationError') {
      console.error("Validation errors:", createError.errors);
      const validationErrors = createError.errors.map(err => ({
        path: err.path,
        message: err.message,
        value: err.value,
        type: err.type,
      }));
      const errorMessages = validationErrors.map(err => `${err.path}: ${err.message}`).join(', ');
      console.error("Formatted validation errors:", validationErrors);
      return errorResponse(
        res,
        `Dữ liệu không hợp lệ: ${errorMessages}`,
        HTTP_STATUS.BAD_REQUEST,
        validationErrors
      );
    }
    
    if (createError.name === 'SequelizeUniqueConstraintError') {
      const uniqueErrors = createError.errors.map(err => ({
        path: err.path,
        message: err.message,
        value: err.value,
      }));
      return errorResponse(
        res,
        `Mã phiếu nhập đã tồn tại: ${receiptData.code}`,
        HTTP_STATUS.BAD_REQUEST,
        uniqueErrors
      );
    }
    
    if (createError.name === 'SequelizeForeignKeyConstraintError') {
      return errorResponse(
        res,
        `Lỗi tham chiếu: ${createError.message}`,
        HTTP_STATUS.BAD_REQUEST,
        [{ message: createError.message }]
      );
    }
    
    return errorResponse(
      res,
      `Lỗi khi tạo phiếu nhập: ${createError.message}`,
      HTTP_STATUS.INTERNAL_SERVER_ERROR
    );
  }

  // CHỈ cập nhật tồn kho khi status = COMPLETED (thủ kho đã thực hiện nhập)
  // Không cập nhật tồn kho khi tạo mới, chỉ khi thủ kho hoàn thành

  const populated = await GoodsReceipt.findByPk(receipt.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Supplier,
        as: "supplier",
        attributes: ["name", "code"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["name", "code", "address", "phone"],
        required: false,
      },
      {
        model: PurchaseOrder,
        as: "purchaseOrder",
        attributes: ["code", "orderDate"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName", "username"],
      },
      {
        model: User,
        as: "confirmedBy",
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
  const oldReceipt = await GoodsReceipt.findByPk(req.params.id);
  if (!oldReceipt) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu nhập",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Chỉ Admin mới được chỉnh sửa khi đã hoàn thành
  if (
    oldReceipt.status === GOODS_RECEIPT_STATUS.COMPLETED &&
    req.user.role !== USER_ROLES.ADMIN
  ) {
    return errorResponse(
      res,
      "Chỉ Admin mới có quyền chỉnh sửa phiếu nhập đã hoàn thành",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Chuẩn bị dữ liệu update
  const updateData = { ...req.body };

  // Chặn cập nhật trạng thái lùi (gây sai lệch tồn kho)
  // Luồng hợp lệ: PENDING -> CONFIRMED -> COMPLETED (và có thể CANCELLED từ PENDING/CONFIRMED nếu muốn)
  if (updateData.status && updateData.status !== oldReceipt.status) {
    const orderMap = {
      [GOODS_RECEIPT_STATUS.PENDING]: 1,
      [GOODS_RECEIPT_STATUS.CONFIRMED]: 2,
      [GOODS_RECEIPT_STATUS.COMPLETED]: 3,
      [GOODS_RECEIPT_STATUS.CANCELLED]: 99, // terminal
    };

    const oldRank = orderMap[oldReceipt.status];
    const newRank = orderMap[updateData.status];

    // Không cho phép set status "lạ"
    if (!newRank) {
      return errorResponse(res, "Trạng thái phiếu nhập không hợp lệ", HTTP_STATUS.BAD_REQUEST);
    }

    // Không cho phép từ COMPLETED chuyển sang trạng thái khác
    if (oldReceipt.status === GOODS_RECEIPT_STATUS.COMPLETED) {
      return errorResponse(
        res,
        "Không cho phép thay đổi trạng thái của phiếu nhập đã hoàn thành",
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Không cho phép lùi trạng thái (ví dụ CONFIRMED -> PENDING)
    if (oldRank && newRank < oldRank) {
      return errorResponse(
        res,
        "Không cho phép cập nhật trạng thái lùi vì sẽ gây sai lệch tồn kho",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }

  // Ràng buộc: 1 đơn đặt hàng chỉ được dùng trong 1 phiếu nhập
  if (updateData.purchaseOrderId) {
    const poId = parseInt(updateData.purchaseOrderId);
    if (isNaN(poId)) {
      return errorResponse(res, "purchaseOrderId không hợp lệ", HTTP_STATUS.BAD_REQUEST);
    }

    const existingByOrder = await GoodsReceipt.findOne({
      where: {
        purchaseOrderId: poId,
        id: { [Op.ne]: oldReceipt.id },
      },
    });
    if (existingByOrder) {
      return errorResponse(
        res,
        "Đơn đặt hàng này đã được sử dụng trong một phiếu nhập khác",
        HTTP_STATUS.BAD_REQUEST
      );
    }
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

  await oldReceipt.update(updateData);

  const receipt = await GoodsReceipt.findByPk(oldReceipt.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Supplier,
        as: "supplier",
        attributes: ["name", "code"],
        required: false,
      },
      {
        model: PurchaseOrder,
        as: "purchaseOrder",
        attributes: ["code", "orderDate"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName", "username"],
      },
      {
        model: User,
        as: "confirmedBy",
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
  const wasCompleted = oldReceipt.status === GOODS_RECEIPT_STATUS.COMPLETED;
  const isNowCompleted = receipt.status === GOODS_RECEIPT_STATUS.COMPLETED;

  // Nếu Admin chỉnh sửa phiếu đã COMPLETED và có thay đổi items, cần điều chỉnh tồn kho
  if (
    wasCompleted &&
    isNowCompleted &&
    req.user.role === USER_ROLES.ADMIN &&
    JSON.stringify(oldReceipt.items) !== JSON.stringify(receipt.items)
  ) {
    // Tìm và xóa các InventoryCard cũ liên quan đến phiếu này
    await InventoryCard.destroy({
      where: {
        referenceType: "GoodsReceipt",
        referenceId: receipt.id,
      },
    });

    // Điều chỉnh tồn kho: trừ lại số lượng cũ
    for (const oldItem of oldReceipt.items) {
      let oldProductId = oldItem.productId || oldItem.product;
      
      // Validate và chuẩn hóa productId
      if (oldProductId) {
        oldProductId = parseInt(oldProductId);
        if (!isNaN(oldProductId)) {
          const product = await Product.findByPk(oldProductId);
          if (product) {
            await product.update({
              currentStock: parseFloat(product.currentStock) - parseFloat(oldItem.quantity),
            });
          }
        }
      }
    }

    // Thêm lại số lượng mới
    for (const item of receipt.items) {
      // Lấy productId từ item (có thể là product hoặc productId)
      let productId = item.productId || item.product;
      
      // Validate productId
      if (!productId) {
        console.error("Item missing productId:", item);
        return errorResponse(
          res,
          `Sản phẩm trong phiếu nhập không có ID hợp lệ. Vui lòng kiểm tra lại.`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
      
      // Chuẩn hóa productId thành INTEGER
      productId = parseInt(productId);
      if (isNaN(productId)) {
        console.error("Invalid productId:", item.productId || item.product);
        return errorResponse(
          res,
          `ID sản phẩm không hợp lệ: ${item.productId || item.product}`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
      
      const warehouseId = receipt.warehouseId;
      
      if (!warehouseId) {
        return errorResponse(
          res,
          "Phiếu nhập không có thông tin kho",
          HTTP_STATUS.BAD_REQUEST
        );
      }
      
      const currentBalance = await InventoryCard.getCurrentBalance(
        productId,
        warehouseId
      );
      const newBalance = currentBalance + parseFloat(item.quantity);

      await InventoryCard.create({
        productId,
        warehouseId,
        transactionDate: receipt.receiptDate,
        transactionType: TRANSACTION_TYPES.RECEIPT,
        referenceType: "GoodsReceipt",
        referenceId: receipt.id,
        referenceCode: receipt.code,
        quantityIn: item.quantity,
        quantityOut: 0,
        balance: newBalance,
        price: item.price,
        note: `Nhập kho từ ${
          receipt.sourceType === "SUPPLIER" ? "nhà cung cấp" : "phân xưởng"
        } (Điều chỉnh bởi Admin)`,
        createdById: req.user.id,
      });

      const product = await Product.findByPk(productId);
      if (product) {
        await product.update({
          currentStock: parseFloat(product.currentStock) + parseFloat(item.quantity),
        });
      }
    }
  } else if (!wasCompleted && isNowCompleted) {
    // Thủ kho thực hiện nhập - cập nhật tồn kho
    for (const item of receipt.items) {
      // Lấy productId từ item (có thể là product hoặc productId)
      let productId = item.productId || item.product;
      
      // Validate productId
      if (!productId) {
        console.error("Item missing productId:", item);
        return errorResponse(
          res,
          `Sản phẩm trong phiếu nhập không có ID hợp lệ. Vui lòng kiểm tra lại.`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
      
      // Chuẩn hóa productId thành INTEGER
      productId = parseInt(productId);
      if (isNaN(productId)) {
        console.error("Invalid productId:", item.productId || item.product);
        return errorResponse(
          res,
          `ID sản phẩm không hợp lệ: ${item.productId || item.product}`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
      
      const warehouseId = receipt.warehouseId;
      
      if (!warehouseId) {
        return errorResponse(
          res,
          "Phiếu nhập không có thông tin kho",
          HTTP_STATUS.BAD_REQUEST
        );
      }
      
      const currentBalance = await InventoryCard.getCurrentBalance(
        productId,
        warehouseId
      );
      const newBalance = currentBalance + parseFloat(item.quantity);

      await InventoryCard.create({
        productId,
        warehouseId,
        transactionDate: receipt.receiptDate,
        transactionType: TRANSACTION_TYPES.RECEIPT,
        referenceType: "GoodsReceipt",
        referenceId: receipt.id,
        referenceCode: receipt.code,
        quantityIn: item.quantity,
        quantityOut: 0,
        balance: newBalance,
        price: item.price,
        note: `Nhập kho từ ${
          receipt.sourceType === "SUPPLIER" ? "nhà cung cấp" : "phân xưởng"
        }`,
        createdById: req.user.id,
      });

      const product = await Product.findByPk(productId);
      if (product) {
        await product.update({
          currentStock: parseFloat(product.currentStock) + parseFloat(item.quantity),
        });
      }
    }

    // Cập nhật keeper nếu chưa có
    if (!receipt.keeperId) {
      await receipt.update({ keeperId: req.user.id });
    }
  }

  const receiptData = receipt.toJSON();
  receiptData.items = await populateItemsProduct(receiptData.items);

  return successResponse(res, receiptData);
});

// Xác nhận phiếu nhập (Manager xác nhận, chuyển sang CONFIRMED)
const confirm = asyncHandler(async (req, res) => {
  const receipt = await GoodsReceipt.findByPk(req.params.id);
  if (!receipt) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu nhập",
      HTTP_STATUS.NOT_FOUND
    );
  }

  if (
    receipt.status !== GOODS_RECEIPT_STATUS.DRAFT &&
    receipt.status !== GOODS_RECEIPT_STATUS.PENDING
  ) {
    return errorResponse(
      res,
      "Chỉ có thể xác nhận phiếu nhập ở trạng thái Nháp hoặc Chờ xác nhận",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Chỉ MANAGER hoặc ADMIN mới có quyền xác nhận phiếu nhập
  if (![USER_ROLES.MANAGER, USER_ROLES.ADMIN].includes(req.user.role)) {
    return errorResponse(
      res,
      "Chỉ Người quản lý kho mới có quyền xác nhận phiếu nhập",
      HTTP_STATUS.FORBIDDEN
    );
  }

  await receipt.update({
    status: GOODS_RECEIPT_STATUS.CONFIRMED,
    confirmedById: req.user.id,
    confirmedDate: new Date(),
  });

  const populated = await GoodsReceipt.findByPk(receipt.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Supplier,
        as: "supplier",
        attributes: ["name", "code"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["name", "code", "address", "phone"],
        required: false,
      },
      {
        model: PurchaseOrder,
        as: "purchaseOrder",
        attributes: ["code", "orderDate"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName", "username"],
      },
      {
        model: User,
        as: "confirmedBy",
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

  return successResponse(res, populatedData, "Xác nhận phiếu nhập thành công");
});

// Hoàn thành phiếu nhập (Keeper thực hiện nhập kho)
const complete = asyncHandler(async (req, res) => {
  const receipt = await GoodsReceipt.findByPk(req.params.id);
  if (!receipt) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu nhập",
      HTTP_STATUS.NOT_FOUND
    );
  }

  if (receipt.status !== GOODS_RECEIPT_STATUS.CONFIRMED) {
    return errorResponse(
      res,
      "Chỉ có thể hoàn thành phiếu nhập đã được xác nhận",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Chỉ WAREHOUSE_KEEPER hoặc ADMIN mới có quyền hoàn thành phiếu nhập
  if (
    ![USER_ROLES.WAREHOUSE_KEEPER, USER_ROLES.ADMIN].includes(req.user.role)
  ) {
    return errorResponse(
      res,
      "Chỉ Thủ kho mới có quyền thực hiện nhập kho",
      HTTP_STATUS.FORBIDDEN
    );
  }

  // Kiểm tra thủ kho có phải là thủ kho của kho này không
  const warehouse = await Warehouse.findByPk(receipt.warehouseId);
  if (warehouse && warehouse.keeperId) {
    if (
      warehouse.keeperId !== req.user.id &&
      req.user.role !== USER_ROLES.ADMIN
    ) {
      return errorResponse(
        res,
        "Bạn không phải là thủ kho của kho này. Chỉ thủ kho được phân công mới có quyền thực hiện nhập kho",
        HTTP_STATUS.FORBIDDEN
      );
    }
  }

  // Log để debug
  console.log("Receipt items:", JSON.stringify(receipt.items, null, 2));
  console.log("Receipt items type:", typeof receipt.items, Array.isArray(receipt.items));
  
  // Đảm bảo items là array
  const items = Array.isArray(receipt.items) ? receipt.items : (typeof receipt.items === 'string' ? JSON.parse(receipt.items) : []);
  
  if (!items || items.length === 0) {
    return errorResponse(
      res,
      "Phiếu nhập không có sản phẩm nào",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Cập nhật tồn kho
  for (const item of items) {
    console.log("Processing item:", JSON.stringify(item, null, 2));
    
    // Lấy productId từ item (có thể là product hoặc productId, có thể là object hoặc ID)
    let productId = item.productId || item.product;
    
    // Nếu product là object, lấy ID từ object
    if (productId && typeof productId === 'object') {
      productId = productId.id || productId._id || productId.productId;
    }
    
    // Validate productId
    if (!productId) {
      console.error("Item missing productId:", JSON.stringify(item, null, 2));
      return errorResponse(
        res,
        `Sản phẩm trong phiếu nhập không có ID hợp lệ. Vui lòng kiểm tra lại. Item: ${JSON.stringify(item)}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }
    
    // Chuẩn hóa productId thành INTEGER
    productId = parseInt(productId);
    if (isNaN(productId) || productId <= 0) {
      console.error("Invalid productId:", item.productId || item.product, "Parsed:", productId);
      return errorResponse(
        res,
        `ID sản phẩm không hợp lệ: ${item.productId || item.product}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }
    
    console.log("Valid productId:", productId);
    
    const warehouseId = receipt.warehouseId;
    
    if (!warehouseId) {
      return errorResponse(
        res,
        "Phiếu nhập không có thông tin kho",
        HTTP_STATUS.BAD_REQUEST
      );
    }
    
    const currentBalance = await InventoryCard.getCurrentBalance(
      productId,
      warehouseId
    );
    const newBalance = currentBalance + parseFloat(item.quantity);

    await InventoryCard.create({
      productId,
      warehouseId,
      transactionDate: receipt.receiptDate,
      transactionType: TRANSACTION_TYPES.RECEIPT,
      referenceType: "GoodsReceipt",
      referenceId: receipt.id,
      referenceCode: receipt.code,
      quantityIn: item.quantity,
      quantityOut: 0,
      balance: newBalance,
      price: item.price,
      note: `Nhập kho từ ${
        receipt.sourceType === "SUPPLIER" ? "nhà cung cấp" : "phân xưởng"
      }`,
      createdById: req.user.id,
    });

    const product = await Product.findByPk(productId);
    if (product) {
      await product.update({
        currentStock: parseFloat(product.currentStock) + parseFloat(item.quantity),
      });
    }
  }

  await receipt.update({
    status: GOODS_RECEIPT_STATUS.COMPLETED,
    keeperId: req.user.id,
  });

  // Nếu phiếu nhập gắn với lệnh sản xuất -> tự động chuyển lệnh sang Hoàn thành
  if (receipt.productionOrderId) {
    try {
      const productionOrder = await ProductionOrder.findByPk(receipt.productionOrderId);
      if (productionOrder && productionOrder.status !== "COMPLETED") {
        await productionOrder.update({ status: "COMPLETED" });
        console.log(
          `Đã tự động chuyển trạng thái lệnh sản xuất ${productionOrder.code} sang "Hoàn thành"`
        );
      }
    } catch (error) {
      console.error("Lỗi khi cập nhật trạng thái lệnh sản xuất:", error);
      // Không chặn quá trình hoàn thành phiếu nhập nếu cập nhật lệnh sản xuất thất bại
    }
  }

  // Nếu phiếu nhập được tạo từ đơn đặt hàng, tự động chuyển trạng thái đơn đặt hàng sang "Đã nhận hàng"
  if (receipt.purchaseOrderId) {
    try {
      const purchaseOrder = await PurchaseOrder.findByPk(receipt.purchaseOrderId);
      if (purchaseOrder) {
        // Chỉ cập nhật nếu đơn đặt hàng đã được duyệt (APPROVED)
        // Tránh cập nhật nếu đã là RECEIVED hoặc các trạng thái khác không hợp lệ
        if (purchaseOrder.status === "APPROVED") {
          await purchaseOrder.update({
            status: "RECEIVED",
          });
          console.log(`Đã tự động chuyển trạng thái đơn đặt hàng ${purchaseOrder.code} sang "Đã nhận hàng"`);
        }
      }
    } catch (error) {
      // Log lỗi nhưng không làm gián đoạn quá trình hoàn thành phiếu nhập
      console.error("Lỗi khi cập nhật trạng thái đơn đặt hàng:", error);
    }
  }

  const populated = await GoodsReceipt.findByPk(receipt.id, {
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code", "type"],
      },
      {
        model: Supplier,
        as: "supplier",
        attributes: ["name", "code"],
        required: false,
      },
      {
        model: Workshop,
        as: "workshop",
        attributes: ["name", "code", "address", "phone"],
        required: false,
      },
      {
        model: PurchaseOrder,
        as: "purchaseOrder",
        attributes: ["code", "orderDate"],
        required: false,
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName", "username"],
      },
      {
        model: User,
        as: "confirmedBy",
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

  return successResponse(res, populatedData, "Hoàn thành phiếu nhập thành công");
});

const deleteReceipt = asyncHandler(async (req, res) => {
  const receipt = await GoodsReceipt.findByPk(req.params.id);
  if (!receipt) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu nhập",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Nếu phiếu đã hoàn thành (COMPLETED), cần trả tồn kho về
  if (receipt.status === GOODS_RECEIPT_STATUS.COMPLETED) {
    // Xóa các InventoryCard liên quan
    await InventoryCard.destroy({
      where: {
        referenceType: "GoodsReceipt",
        referenceId: receipt.id,
      },
    });

    // Parse items - có thể là array hoặc JSON string
    let items = [];
    if (Array.isArray(receipt.items)) {
      items = receipt.items;
    } else if (receipt.items && typeof receipt.items === 'string') {
      try {
        const parsed = JSON.parse(receipt.items);
        items = Array.isArray(parsed) ? parsed : [];
      } catch {
        items = [];
      }
    }

    // Trả tồn kho về: giảm số lượng đã tăng khi nhập
    for (const item of items) {
      // Lấy productId từ nhiều nguồn có thể
      let productId = item.productId || item.product;
      
      // Nếu productId là object, lấy ID từ object
      if (productId && typeof productId === 'object') {
        productId = productId.id || productId._id || productId.productId;
      }
      
      // Validate và chuẩn hóa productId thành integer
      if (productId) {
        const parsedId = parseInt(productId);
        if (!isNaN(parsedId)) {
          const product = await Product.findByPk(parsedId);
          if (product) {
            const quantity = parseFloat(item.quantity) || 0;
            const currentStock = parseFloat(product.currentStock) || 0;
            const newStock = Math.max(0, currentStock - quantity); // Đảm bảo không âm
            
            await product.update({
              currentStock: newStock,
            });
          }
        }
      }
    }
  }

  await receipt.destroy();
  return successResponse(res, null, "Xóa phiếu nhập thành công");
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteReceipt,
  confirm,
  complete,
};
