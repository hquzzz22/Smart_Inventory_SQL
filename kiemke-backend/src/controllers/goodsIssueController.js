const GoodsIssue = require("../models/GoodsIssue");
const InventoryCard = require("../models/InventoryCard");
const Product = require("../models/Product");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const {
  HTTP_STATUS,
  TRANSACTION_TYPES,
  GOODS_ISSUE_STATUS,
  ERROR_MESSAGES,
} = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, status, warehouse } = req.query;
  const query = {};
  if (search) query.code = { $regex: search, $options: "i" };
  if (status) query.status = status;
  if (warehouse) query.warehouse = warehouse;

  const issues = await GoodsIssue.find(query)
    .populate("warehouse", "name code")
    .populate("agent", "name code")
    .populate("productionOrder", "code workshop")
    .populate("items.product", "name code unit")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await GoodsIssue.countDocuments(query);
  return successResponse(res, {
    issues,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const issue = await GoodsIssue.findById(req.params.id)
    .populate("warehouse", "name code")
    .populate("agent", "name code")
    .populate("productionOrder", "code workshop")
    .populate("items.product", "name code unit");
  if (!issue) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, issue);
});

const create = asyncHandler(async (req, res) => {
  const { USER_ROLES, WAREHOUSE_TYPES } = require("../config/constant");
  const Warehouse = require("../models/Warehouse");

  // Kiểm tra quyền tạo phiếu xuất theo loại kho
  if (req.body.warehouse) {
    const warehouse = await Warehouse.findById(req.body.warehouse);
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
      if (req.body.issueType === "PRODUCTION" && !req.body.productionOrder) {
        return errorResponse(
          res,
          "Phiếu xuất kho nguyên liệu/nhiên liệu/phụ tùng phải có lệnh sản xuất từ ban giám đốc",
          HTTP_STATUS.BAD_REQUEST
        );
      }

      // Kiểm tra lệnh sản xuất có tồn tại và đã được duyệt không
      if (req.body.issueType === "PRODUCTION" && req.body.productionOrder) {
        const ProductionOrder = require("../models/ProductionOrder");
        const productionOrder = await ProductionOrder.findById(
          req.body.productionOrder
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
        // Lưu ý: productionOrder.warehouse không còn bắt buộc vì có thể xuất từ nhiều kho
        // Không cần kiểm tra warehouse trong lệnh sản xuất nữa
      }
    }
  }

  // Validation: Mỗi phiếu xuất chỉ xuất cho một đối tượng nhận hàng
  if (req.body.issueType === "SALE") {
    // Xuất bán hàng - phải có agent hoặc receiver
    if (!req.body.agent && !req.body.receiver) {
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
    createdBy: req.user.id,
    status: req.body.status || GOODS_ISSUE_STATUS.DRAFT,
  };

  // Xử lý các trường ObjectId rỗng
  if (issueData.agent === "" || issueData.agent === null) {
    delete issueData.agent;
  }

  // Đảm bảo items có amount được tính
  if (issueData.items && issueData.items.length > 0) {
    issueData.items = issueData.items.map((item) => ({
      ...item,
      amount: item.amount || item.quantity * item.price,
    }));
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

  const populated = await GoodsIssue.findById(issue._id)
    .populate("warehouse", "name code type")
    .populate("agent", "name code")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username")
    .populate("keeper", "fullName username");
  return createdResponse(res, populated);
});

const update = asyncHandler(async (req, res) => {
  const oldIssue = await GoodsIssue.findById(req.params.id);
  if (!oldIssue) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu xuất",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Không cho phép chỉnh sửa khi đã hoàn thành
  if (oldIssue.status === GOODS_ISSUE_STATUS.COMPLETED) {
    return errorResponse(
      res,
      "Không thể chỉnh sửa phiếu xuất đã hoàn thành",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  const issue = await GoodsIssue.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate("warehouse", "name code type")
    .populate("agent", "name code")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username")
    .populate("keeper", "fullName username");

  // CHỈ cập nhật tồn kho khi chuyển sang COMPLETED (thủ kho thực hiện)
  const wasCompleted = oldIssue.status === GOODS_ISSUE_STATUS.COMPLETED;
  const isNowCompleted = issue.status === GOODS_ISSUE_STATUS.COMPLETED;

  if (!wasCompleted && isNowCompleted) {
    // Kiểm tra tồn kho trước khi xuất
    for (const item of issue.items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return errorResponse(
          res,
          `Không tìm thấy sản phẩm ${item.product}`,
          HTTP_STATUS.NOT_FOUND
        );
      }
      if (product.currentStock < item.quantity) {
        return errorResponse(
          res,
          `Sản phẩm ${product.name} không đủ tồn kho. Tồn kho hiện tại: ${product.currentStock}, yêu cầu: ${item.quantity}`,
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const currentBalance = await InventoryCard.getCurrentBalance(
        item.product,
        issue.warehouse
      );

      if (currentBalance < item.quantity) {
        return errorResponse(
          res,
          `Sản phẩm không đủ tồn kho trong thẻ kho. Tồn kho: ${currentBalance}, yêu cầu: ${item.quantity}`,
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const newBalance = currentBalance - item.quantity;

      await InventoryCard.create({
        product: item.product,
        warehouse: issue.warehouse,
        transactionDate: issue.issueDate,
        transactionType: TRANSACTION_TYPES.ISSUE,
        referenceType: "GoodsIssue",
        referenceId: issue._id,
        referenceCode: issue.code,
        quantityIn: 0,
        quantityOut: item.quantity,
        balance: newBalance,
        price: item.price,
        note: `Xuất kho ${
          issue.issueType === "SALE" ? "bán hàng" : "sản xuất"
        }`,
        createdBy: req.user.id,
      });

      await Product.findByIdAndUpdate(item.product, {
        $inc: { currentStock: -item.quantity },
      });
    }

    // Cập nhật keeper nếu chưa có
    if (!issue.keeper) {
      issue.keeper = req.user.id;
      await issue.save();
    }
  }

  return successResponse(res, issue);
});

// Duyệt phiếu xuất (Phân quyền theo loại phiếu xuất)
const approve = asyncHandler(async (req, res) => {
  const { USER_ROLES } = require("../config/constant");
  const issue = await GoodsIssue.findById(req.params.id);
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
  // - Phiếu xuất sản xuất (PRODUCTION): Chỉ DIRECTOR mới được duyệt
  // - Phiếu xuất bán hàng (SALE): SALES hoặc DIRECTOR được duyệt
  // - ADMIN có quyền quản trị nên có thể duyệt tất cả (nhưng nên để DIRECTOR/SALES duyệt theo nghiệp vụ)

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
    const Warehouse = require("../models/Warehouse");
    const { WAREHOUSE_TYPES } = require("../config/constant");
    
    let canApprove = [USER_ROLES.DIRECTOR, USER_ROLES.ADMIN].includes(req.user.role);
    
    // MANAGER chỉ được duyệt nếu là quản lý kho thành phẩm và phiếu thuộc kho đó
    if (req.user.role === USER_ROLES.MANAGER && req.user.warehouse) {
      const userWarehouse = await Warehouse.findById(req.user.warehouse);
      if (userWarehouse && userWarehouse.type === WAREHOUSE_TYPES.THANH_PHAM) {
        const issueWarehouseId = 
          typeof issue.warehouse === "object" 
            ? issue.warehouse._id 
            : issue.warehouse;
        const userWarehouseId = 
          typeof req.user.warehouse === "object"
            ? req.user.warehouse._id
            : req.user.warehouse;
        
        if (issueWarehouseId && issueWarehouseId.toString() === userWarehouseId.toString()) {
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

  // Kiểm tra tồn kho trước khi duyệt
  for (const item of issue.items) {
    const product = await Product.findById(item.product);
    if (!product) {
      return errorResponse(
        res,
        `Không tìm thấy sản phẩm ${item.product}`,
        HTTP_STATUS.NOT_FOUND
      );
    }
    if (product.currentStock < item.quantity) {
      return errorResponse(
        res,
        `Sản phẩm ${product.name} không đủ tồn kho. Tồn kho hiện tại: ${product.currentStock}, yêu cầu: ${item.quantity}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }

  issue.status = GOODS_ISSUE_STATUS.APPROVED || GOODS_ISSUE_STATUS.IN_PROGRESS;
  issue.approvedBy = req.user.id;
  issue.approvedDate = new Date();
  await issue.save();

  const populated = await GoodsIssue.findById(issue._id)
    .populate("warehouse", "name code type")
    .populate("agent", "name code")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username")
    .populate("keeper", "fullName username");

  return successResponse(res, populated, "Duyệt phiếu xuất thành công");
});

// Hoàn thành phiếu xuất (Keeper thực hiện xuất kho)
const complete = asyncHandler(async (req, res) => {
  const { USER_ROLES } = require("../config/constant");
  const Warehouse = require("../models/Warehouse");
  const issue = await GoodsIssue.findById(req.params.id);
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
  const warehouse = await Warehouse.findById(issue.warehouse);
  if (warehouse && warehouse.keeper) {
    if (
      warehouse.keeper.toString() !== req.user.id.toString() &&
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
  for (const item of issue.items) {
    const product = await Product.findById(item.product);
    if (!product) {
      return errorResponse(
        res,
        `Không tìm thấy sản phẩm ${item.product}`,
        HTTP_STATUS.NOT_FOUND
      );
    }
    if (product.currentStock < item.quantity) {
      return errorResponse(
        res,
        `Sản phẩm ${product.name} không đủ tồn kho. Tồn kho hiện tại: ${product.currentStock}, yêu cầu: ${item.quantity}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const currentBalance = await InventoryCard.getCurrentBalance(
      item.product,
      issue.warehouse
    );

    if (currentBalance < item.quantity) {
      return errorResponse(
        res,
        `Sản phẩm không đủ tồn kho trong thẻ kho. Tồn kho: ${currentBalance}, yêu cầu: ${item.quantity}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const newBalance = currentBalance - item.quantity;

    await InventoryCard.create({
      product: item.product,
      warehouse: issue.warehouse,
      transactionDate: issue.issueDate,
      transactionType: TRANSACTION_TYPES.ISSUE,
      referenceType: "GoodsIssue",
      referenceId: issue._id,
      referenceCode: issue.code,
      quantityIn: 0,
      quantityOut: item.quantity,
      balance: newBalance,
      price: item.price,
      note: `Xuất kho ${issue.issueType === "SALE" ? "bán hàng" : "sản xuất"}`,
      createdBy: req.user.id,
    });

    await Product.findByIdAndUpdate(item.product, {
      $inc: { currentStock: -item.quantity },
    });
  }

  issue.status = GOODS_ISSUE_STATUS.COMPLETED;
  issue.keeper = req.user.id;
  await issue.save();

  const populated = await GoodsIssue.findById(issue._id)
    .populate("warehouse", "name code type")
    .populate("agent", "name code")
    .populate("createdBy", "fullName username")
    .populate("approvedBy", "fullName username")
    .populate("keeper", "fullName username");

  return successResponse(res, populated, "Hoàn thành phiếu xuất thành công");
});

const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await GoodsIssue.findById(req.params.id);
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
    await InventoryCard.deleteMany({
      referenceType: "GoodsIssue",
      referenceId: issue._id,
    });

    // Trả tồn kho về: tăng số lượng đã giảm khi xuất
    for (const item of issue.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { currentStock: item.quantity },
      });
    }
  }

  await issue.deleteOne();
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
