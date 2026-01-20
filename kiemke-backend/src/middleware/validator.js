const { body, param, query, validationResult } = require("express-validator");
const { HTTP_STATUS } = require("../config/constant");

// Middleware kiểm tra kết quả validation
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: "Dữ liệu không hợp lệ",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }

  next();
};

// Validation rules cho User
const userValidation = {
  register: [
    body("username")
      .trim()
      .isLength({ min: 3 })
      .withMessage("Tên đăng nhập phải có ít nhất 3 ký tự")
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage("Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Mật khẩu phải có ít nhất 6 ký tự"),
    body("fullName").trim().notEmpty().withMessage("Vui lòng nhập họ tên"),
    body("email")
      .trim()
      .isEmail()
      .withMessage("Email không hợp lệ")
      .normalizeEmail(),
    body("phone")
      .optional()
      .matches(/^[0-9]{10,11}$/)
      .withMessage("Số điện thoại không hợp lệ"),
    body("role")
      .optional()
      .isIn([
        "ADMIN",
        "MANAGER",
        "WAREHOUSE_KEEPER",
        "ACCOUNTANT",
        "SALES",
        "SUPPLY",
        "DIRECTOR",
      ])
      .withMessage("Vai trò không hợp lệ"),
  ],

  login: [
    body("username")
      .trim()
      .notEmpty()
      .withMessage("Vui lòng nhập tên đăng nhập"),
    body("password").notEmpty().withMessage("Vui lòng nhập mật khẩu"),
  ],

  update: [
    body("fullName")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Họ tên không được để trống"),
    body("email")
      .optional()
      .trim()
      .isEmail()
      .withMessage("Email không hợp lệ")
      .normalizeEmail(),
    body("phone")
      .optional()
      .matches(/^[0-9]{10,11}$/)
      .withMessage("Số điện thoại không hợp lệ"),
    body("password")
      .optional()
      .isLength({ min: 6 })
      .withMessage("Mật khẩu phải có ít nhất 6 ký tự"),
    body("role")
      .optional()
      .isIn([
        "ADMIN",
        "MANAGER",
        "WAREHOUSE_KEEPER",
        "ACCOUNTANT",
        "SALES",
        "SUPPLY",
        "DIRECTOR",
      ])
      .withMessage("Vai trò không hợp lệ"),
    body("warehouse").optional().isInt().withMessage("ID kho không hợp lệ"),
  ],
};

// Validation rules cho Product
const productValidation = {
  create: [
    body("code")
      .trim()
      .notEmpty()
      .withMessage("Vui lòng nhập mã hàng hóa")
      .isLength({ max: 20 })
      .withMessage("Mã hàng hóa không được quá 20 ký tự"),
    body("name").trim().notEmpty().withMessage("Vui lòng nhập tên hàng hóa"),
    body("category")
      .notEmpty()
      .withMessage("Vui lòng chọn danh mục")
      .isInt()
      .withMessage("ID danh mục không hợp lệ"),
    body("unit").notEmpty().withMessage("Vui lòng chọn đơn vị tính"),
    body("price")
      .isNumeric()
      .withMessage("Đơn giá phải là số")
      .isFloat({ min: 0 })
      .withMessage("Đơn giá phải lớn hơn hoặc bằng 0"),
    body("warehouse")
      .notEmpty()
      .withMessage("Vui lòng chọn kho")
      .isInt()
      .withMessage("ID kho không hợp lệ"),
    body("minStock")
      .optional()
      .isNumeric()
      .withMessage("Mức tồn kho tối thiểu phải là số"),
    body("maxStock")
      .optional()
      .isNumeric()
      .withMessage("Mức tồn kho tối đa phải là số"),
  ],

  update: [
    body("name")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Tên hàng hóa không được để trống"),
    body("price")
      .optional()
      .isNumeric()
      .withMessage("Đơn giá phải là số")
      .isFloat({ min: 0 })
      .withMessage("Đơn giá phải lớn hơn hoặc bằng 0"),
  ],
};

// Validation rules cho Warehouse
const warehouseValidation = {
  create: [
    body("code").trim().notEmpty().withMessage("Vui lòng nhập mã kho"),
    body("name").trim().notEmpty().withMessage("Vui lòng nhập tên kho"),
    body("type")
      .notEmpty()
      .withMessage("Vui lòng chọn loại kho")
      .isIn(["NGUYEN_LIEU", "NHIEN_LIEU", "PHU_TUNG", "THANH_PHAM"])
      .withMessage("Loại kho không hợp lệ"),
    body("manager")
      .optional()
      .isInt()
      .withMessage("ID người quản lý không hợp lệ"),
    body("keeper")
      .optional()
      .isInt()
      .withMessage("ID thủ kho không hợp lệ"),
  ],
};

// Validation rules cho GoodsReceipt
const goodsReceiptValidation = {
  create: [
    body("warehouseId")
      .notEmpty()
      .withMessage("Vui lòng chọn kho nhập")
      .isInt()
      .withMessage("ID kho không hợp lệ"),
    body("sourceType")
      .notEmpty()
      .withMessage("Vui lòng chọn nguồn nhập")
      .isIn(["SUPPLIER", "WORKSHOP"])
      .withMessage("Nguồn nhập không hợp lệ"),
    body("deliveryPerson")
      .trim()
      .notEmpty()
      .withMessage("Vui lòng nhập tên người giao"),
    body("items").isArray({ min: 1 }).withMessage("Phải có ít nhất 1 mặt hàng"),
    body("items.*.product")
      .notEmpty()
      .withMessage("Vui lòng chọn sản phẩm")
      .isInt()
      .withMessage("ID sản phẩm không hợp lệ"),
    body("items.*.quantity")
      .isNumeric()
      .withMessage("Số lượng phải là số")
      .isFloat({ min: 1 })
      .withMessage("Số lượng phải lớn hơn 0"),
    body("items.*.price")
      .isNumeric()
      .withMessage("Đơn giá phải là số")
      .isFloat({ min: 0 })
      .withMessage("Đơn giá phải lớn hơn hoặc bằng 0"),
  ],
};

// Validation rules cho GoodsIssue
const goodsIssueValidation = {
  create: [
    // New payload uses Sequelize-style foreign keys: warehouseId/agentId/productionOrderId
    // Keep backward-compat with old field name `warehouse` (optional).
    body("warehouseId")
      .notEmpty()
      .withMessage("Vui lòng chọn kho xuất")
      .isInt()
      .withMessage("ID kho không hợp lệ"),
    body("warehouse")
      .optional()
      .isInt()
      .withMessage("ID kho không hợp lệ"),
    body("issueType")
      .notEmpty()
      .withMessage("Vui lòng chọn loại xuất")
      .isIn(["PRODUCTION", "SALE"])
      .withMessage("Loại xuất không hợp lệ"),
    body("receiver")
      .trim()
      .notEmpty()
      .withMessage("Vui lòng nhập tên người nhận"),
    body("items").isArray({ min: 1 }).withMessage("Phải có ít nhất 1 mặt hàng"),
    body("items.*.product")
      .notEmpty()
      .withMessage("Vui lòng chọn sản phẩm")
      .isInt()
      .withMessage("ID sản phẩm không hợp lệ"),
    body("items.*.quantity")
      .isNumeric()
      .withMessage("Số lượng phải là số")
      .isFloat({ min: 1 })
      .withMessage("Số lượng phải lớn hơn 0"),
    body("items.*.price")
      .isNumeric()
      .withMessage("Đơn giá phải là số")
      .isFloat({ min: 0 })
      .withMessage("Đơn giá phải lớn hơn hoặc bằng 0"),
  ],
};

// Helper để tạo validation đơn giản
const createSimpleValidation = () => ({
  getAll: [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1 }),
  ],
  getById: [param("id").isInt().withMessage("ID không hợp lệ")],
  create: [],
  update: [param("id").isInt().withMessage("ID không hợp lệ")],
    delete: [param("id").isInt().withMessage("ID không hợp lệ")],
});

// Thêm các validation còn thiếu
userValidation.getAll = createSimpleValidation().getAll;
userValidation.getById = createSimpleValidation().getById;
userValidation.create = userValidation.register;
userValidation.delete = createSimpleValidation().delete;

productValidation.getAll = createSimpleValidation().getAll;
productValidation.getById = createSimpleValidation().getById;
productValidation.delete = createSimpleValidation().delete;

warehouseValidation.getAll = createSimpleValidation().getAll;
warehouseValidation.getById = createSimpleValidation().getById;
warehouseValidation.update = [];
warehouseValidation.delete = createSimpleValidation().delete;

goodsReceiptValidation.getAll = createSimpleValidation().getAll;
goodsReceiptValidation.getById = createSimpleValidation().getById;
goodsReceiptValidation.update = [];
goodsReceiptValidation.delete = createSimpleValidation().delete;

goodsIssueValidation.getAll = createSimpleValidation().getAll;
goodsIssueValidation.getById = createSimpleValidation().getById;
goodsIssueValidation.update = [];
goodsIssueValidation.delete = createSimpleValidation().delete;

// Category validation
const categoryValidation = createSimpleValidation();
categoryValidation.create = [
  body("code").trim().notEmpty().withMessage("Vui lòng nhập mã danh mục"),
  body("name").trim().notEmpty().withMessage("Vui lòng nhập tên danh mục"),
];

// Supplier validation
const supplierValidation = createSimpleValidation();
supplierValidation.create = [
  body("code").trim().notEmpty().withMessage("Vui lòng nhập mã nhà cung cấp"),
  body("name").trim().notEmpty().withMessage("Vui lòng nhập tên nhà cung cấp"),
];

// Agent validation
const agentValidation = createSimpleValidation();
agentValidation.create = [
  body("code").trim().notEmpty().withMessage("Vui lòng nhập mã đại lý"),
  body("name").trim().notEmpty().withMessage("Vui lòng nhập tên đại lý"),
  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Vui lòng nhập số điện thoại")
    .matches(/^[0-9]{10,11}$/)
    .withMessage("Số điện thoại không hợp lệ"),
  body("address").trim().notEmpty().withMessage("Vui lòng nhập địa chỉ"),
  body("email").optional().isEmail().withMessage("Email không hợp lệ"),
  body("representative.name")
    .trim()
    .notEmpty()
    .withMessage("Vui lòng nhập tên người đại diện"),
  body("representative.idCard")
    .trim()
    .notEmpty()
    .withMessage("Vui lòng nhập CMND/CCCD"),
  body("representative.phone").optional().trim(),
  body("representative.email")
    .optional()
    .isEmail()
    .withMessage("Email người đại diện không hợp lệ"),
  body("taxCode").optional().trim(),
];

// Workshop validation
const workshopValidation = createSimpleValidation();
workshopValidation.create = [
  body("code").trim().notEmpty().withMessage("Vui lòng nhập mã phân xưởng"),
  body("name").trim().notEmpty().withMessage("Vui lòng nhập tên phân xưởng"),
  body("address").trim().notEmpty().withMessage("Vui lòng nhập địa chỉ"),
  body("phone")
    .optional()
    .matches(/^[0-9]{10,11}$/)
    .withMessage("Số điện thoại không hợp lệ"),
  body("manager.name").optional().trim(),
  body("manager.phone")
    .optional()
    .matches(/^[0-9]{10,11}$/)
    .withMessage("Số điện thoại người quản lý không hợp lệ"),
  body("manager.email")
    .optional()
    .isEmail()
    .withMessage("Email người quản lý không hợp lệ"),
];

// PurchaseOrder validation
const purchaseOrderValidation = createSimpleValidation();
purchaseOrderValidation.create = [
  body("code").notEmpty().withMessage("Vui lòng nhập số đơn đặt hàng"),
  body("orderType")
    .isIn(["SUPPLIER", "AGENT"])
    .withMessage("Loại đơn hàng không hợp lệ"),
  body("supplier")
    .optional()
    .isInt()
    .withMessage("ID nhà cung cấp không hợp lệ"),
  body("agent").optional().isInt().withMessage("ID đại lý không hợp lệ"),
  body("warehouse").isInt().withMessage("ID kho không hợp lệ"),
  body("sourceWarehouse")
    .optional()
    .isInt()
    .withMessage("ID kho nguồn không hợp lệ"),
  body("orderDate")
    .optional()
    .isISO8601()
    .withMessage("Ngày đặt hàng không hợp lệ"),
  body("expectedDate")
    .isISO8601()
    .withMessage("Ngày dự kiến nhận hàng không hợp lệ"),
  body("items").isArray({ min: 1 }).withMessage("Phải có ít nhất 1 mặt hàng"),
  body("items.*.product").isInt().withMessage("ID sản phẩm không hợp lệ"),
  body("items.*.quantity")
    .isFloat({ min: 0.01 })
    .withMessage("Số lượng phải lớn hơn 0"),
  body("items.*.price")
    .isFloat({ min: 0 })
    .withMessage("Đơn giá phải lớn hơn hoặc bằng 0"),
  body("orderType").custom((orderType, { req }) => {
    if (orderType === "SUPPLIER") {
      if (!req.body.supplier) {
        throw new Error("Đơn hàng từ nhà cung cấp phải có nhà cung cấp");
      }
    }
    if (orderType === "AGENT") {
      if (!req.body.agent) {
        throw new Error("Đơn hàng từ đại lý phải có đại lý");
      }
    }
    return true;
  }),
];

// ProductionOrder validation
const productionOrderValidation = createSimpleValidation();
productionOrderValidation.create = [
  body("code").notEmpty().withMessage("Vui lòng nhập số lệnh sản xuất"),
  body("warehouse").optional().isInt().withMessage("ID kho không hợp lệ"), // Không bắt buộc
  body("workshop")
    .isInt()
    .withMessage("Vui lòng chọn phân xưởng/đơn vị sản xuất"),
  body("receiver")
    .trim()
    .notEmpty()
    .withMessage("Vui lòng nhập họ tên người nhận"),
  body("orderDate")
    .optional()
    .isISO8601()
    .withMessage("Ngày lệnh không hợp lệ"),
  body("expectedDate")
    .isISO8601()
    .withMessage("Ngày dự kiến xuất hàng không hợp lệ"),
  body("finishedProducts")
    .isArray({ min: 1 })
    .withMessage("Phải có ít nhất 1 thành phẩm"),
  body("finishedProducts.*.product")
    .isInt()
    .withMessage("ID thành phẩm không hợp lệ"),
  body("finishedProducts.*.quantity")
    .isFloat({ min: 0.01 })
    .withMessage("Số lượng phải lớn hơn 0"),
  body("finishedProducts.*.price")
    .isFloat({ min: 0 })
    .withMessage("Đơn giá phải lớn hơn hoặc bằng 0"),
];

// Inventory validation
const inventoryValidation = {
  getCards: createSimpleValidation().getAll,
  getCardById: createSimpleValidation().getById,
};

// StockTaking validation
const stockTakingValidation = createSimpleValidation();
stockTakingValidation.create = [
  body("warehouse").isInt().withMessage("ID kho không hợp lệ"),
  body("items").isArray({ min: 1 }).withMessage("Phải có ít nhất 1 mặt hàng"),
];

// Report validation
const reportValidation = {
  getInventoryReport: [],
  exportInventoryReport: [],
};

module.exports = {
  validate,
  userValidation,
  productValidation,
  warehouseValidation,
  categoryValidation,
  supplierValidation,
  agentValidation,
  workshopValidation,
  purchaseOrderValidation,
  productionOrderValidation,
  goodsReceiptValidation,
  goodsIssueValidation,
  inventoryValidation,
  stockTakingValidation,
  reportValidation,
};
