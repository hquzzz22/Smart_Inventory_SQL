const GoodsReceipt = require("../models/GoodsReceipt");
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
  GOODS_RECEIPT_STATUS,
} = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, status, warehouse } = req.query;
  const query = {};
  if (search) query.code = { $regex: search, $options: "i" };
  if (status) query.status = status;
  if (warehouse) query.warehouse = warehouse;

  const receipts = await GoodsReceipt.find(query)
    .populate("warehouse", "name code")
    .populate("supplier", "name code")
    .populate("workshop", "name code address phone")
    .populate("purchaseOrder", "code")
    .populate("productionOrder", "code workshop")
    .populate("items.product", "name code unit")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await GoodsReceipt.countDocuments(query);
  return successResponse(res, {
    receipts,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const receipt = await GoodsReceipt.findById(req.params.id)
    .populate("warehouse", "name code")
    .populate("supplier", "name code")
    .populate("workshop", "name code address phone")
    .populate("purchaseOrder", "code")
    .populate("productionOrder", "code workshop")
    .populate("items.product", "name code unit");
  if (!receipt) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu nhập",
      HTTP_STATUS.NOT_FOUND
    );
  }
  return successResponse(res, receipt);
});

const create = asyncHandler(async (req, res) => {
  const { USER_ROLES, WAREHOUSE_TYPES } = require("../config/constant");
  const Warehouse = require("../models/Warehouse");

  // Kiểm tra quyền tạo phiếu nhập theo loại kho
  if (req.body.warehouse) {
    const warehouse = await Warehouse.findById(req.body.warehouse);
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
    if (!req.body.supplier) {
      return errorResponse(
        res,
        "Phiếu nhập từ nhà cung cấp phải có thông tin nhà cung cấp",
        HTTP_STATUS.BAD_REQUEST
      );
    }
    if (req.body.workshop) {
      return errorResponse(
        res,
        "Phiếu nhập không thể vừa có nhà cung cấp vừa có phân xưởng. Chỉ chọn một trong hai",
        HTTP_STATUS.BAD_REQUEST
      );
    }
  } else if (req.body.sourceType === "WORKSHOP") {
    if (!req.body.workshop) {
      return errorResponse(
        res,
        "Phiếu nhập từ phân xưởng phải có thông tin phân xưởng",
        HTTP_STATUS.BAD_REQUEST
      );
    }
    if (req.body.supplier) {
      return errorResponse(
        res,
        "Phiếu nhập không thể vừa có nhà cung cấp vừa có phân xưởng. Chỉ chọn một trong hai",
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Đối với kho thành phẩm nhập từ phân xưởng: yêu cầu có kiểm tra nhà máy
    // (thủ tục nội bộ, theo thông báo phân xưởng, có kiểm tra nhà máy)
    if (req.body.warehouse) {
      const warehouseForValidation = await Warehouse.findById(
        req.body.warehouse
      );
      if (
        warehouseForValidation &&
        warehouseForValidation.type === WAREHOUSE_TYPES.THANH_PHAM
      ) {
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
    createdBy: req.user.id,
    status: req.body.status || GOODS_RECEIPT_STATUS.DRAFT,
  };

  // Xử lý các trường ObjectId rỗng
  if (receiptData.purchaseOrder === "" || receiptData.purchaseOrder === null) {
    delete receiptData.purchaseOrder;
  }
  if (receiptData.supplier === "" || receiptData.supplier === null) {
    delete receiptData.supplier;
  }

  // Đảm bảo items có amount được tính
  if (receiptData.items && receiptData.items.length > 0) {
    receiptData.items = receiptData.items.map((item) => ({
      ...item,
      amount: item.amount || item.quantity * item.price,
    }));
    // Tính totalAmount nếu chưa có
    if (!receiptData.totalAmount) {
      receiptData.totalAmount = receiptData.items.reduce(
        (sum, item) => sum + (item.amount || 0),
        0
      );
    }
  } else {
    receiptData.totalAmount = 0;
  }

  const receipt = await GoodsReceipt.create(receiptData);

  // CHỈ cập nhật tồn kho khi status = COMPLETED (thủ kho đã thực hiện nhập)
  // Không cập nhật tồn kho khi tạo mới, chỉ khi thủ kho hoàn thành

  const populated = await GoodsReceipt.findById(receipt._id)
    .populate("warehouse", "name code type")
    .populate("supplier", "name code")
    .populate("workshop", "name code address phone")
    .populate("purchaseOrder", "code orderDate")
    .populate("createdBy", "fullName username")
    .populate("confirmedBy", "fullName username")
    .populate("keeper", "fullName username");
  return createdResponse(res, populated);
});

const update = asyncHandler(async (req, res) => {
  const oldReceipt = await GoodsReceipt.findById(req.params.id);
  if (!oldReceipt) {
    return errorResponse(
      res,
      "Không tìm thấy phiếu nhập",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Chỉ Admin mới được chỉnh sửa khi đã hoàn thành
  const { USER_ROLES } = require("../config/constant");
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

  const receipt = await GoodsReceipt.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  )
    .populate("warehouse", "name code type")
    .populate("supplier", "name code")
    .populate("purchaseOrder", "code orderDate")
    .populate("createdBy", "fullName username")
    .populate("confirmedBy", "fullName username")
    .populate("keeper", "fullName username");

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
    await InventoryCard.deleteMany({
      referenceType: "GoodsReceipt",
      referenceId: receipt._id,
    });

    // Điều chỉnh tồn kho: trừ lại số lượng cũ
    for (const oldItem of oldReceipt.items) {
      await Product.findByIdAndUpdate(oldItem.product, {
        $inc: { currentStock: -oldItem.quantity },
      });
    }

    // Thêm lại số lượng mới
    for (const item of receipt.items) {
      const currentBalance = await InventoryCard.getCurrentBalance(
        item.product,
        receipt.warehouse
      );
      const newBalance = currentBalance + item.quantity;

      await InventoryCard.create({
        product: item.product,
        warehouse: receipt.warehouse,
        transactionDate: receipt.receiptDate,
        transactionType: TRANSACTION_TYPES.RECEIPT,
        referenceType: "GoodsReceipt",
        referenceId: receipt._id,
        referenceCode: receipt.code,
        quantityIn: item.quantity,
        quantityOut: 0,
        balance: newBalance,
        price: item.price,
        note: `Nhập kho từ ${
          receipt.sourceType === "SUPPLIER" ? "nhà cung cấp" : "phân xưởng"
        } (Điều chỉnh bởi Admin)`,
        createdBy: req.user.id,
      });

      await Product.findByIdAndUpdate(item.product, {
        $inc: { currentStock: item.quantity },
      });
    }
  } else if (!wasCompleted && isNowCompleted) {
    // Thủ kho thực hiện nhập - cập nhật tồn kho
    for (const item of receipt.items) {
      const currentBalance = await InventoryCard.getCurrentBalance(
        item.product,
        receipt.warehouse
      );
      const newBalance = currentBalance + item.quantity;

      await InventoryCard.create({
        product: item.product,
        warehouse: receipt.warehouse,
        transactionDate: receipt.receiptDate,
        transactionType: TRANSACTION_TYPES.RECEIPT,
        referenceType: "GoodsReceipt",
        referenceId: receipt._id,
        referenceCode: receipt.code,
        quantityIn: item.quantity,
        quantityOut: 0,
        balance: newBalance,
        price: item.price,
        note: `Nhập kho từ ${
          receipt.sourceType === "SUPPLIER" ? "nhà cung cấp" : "phân xưởng"
        }`,
        createdBy: req.user.id,
      });

      await Product.findByIdAndUpdate(item.product, {
        $inc: { currentStock: item.quantity },
      });
    }

    // Cập nhật keeper nếu chưa có
    if (!receipt.keeper) {
      receipt.keeper = req.user.id;
      await receipt.save();
    }
  }

  return successResponse(res, receipt);
});

// Xác nhận phiếu nhập (Manager xác nhận, chuyển sang CONFIRMED)
const confirm = asyncHandler(async (req, res) => {
  const { USER_ROLES } = require("../config/constant");
  const receipt = await GoodsReceipt.findById(req.params.id);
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

  receipt.status = GOODS_RECEIPT_STATUS.CONFIRMED;
  receipt.confirmedBy = req.user.id;
  receipt.confirmedDate = new Date();
  await receipt.save();

  const populated = await GoodsReceipt.findById(receipt._id)
    .populate("warehouse", "name code type")
    .populate("supplier", "name code")
    .populate("workshop", "name code address phone")
    .populate("purchaseOrder", "code orderDate")
    .populate("createdBy", "fullName username")
    .populate("confirmedBy", "fullName username")
    .populate("keeper", "fullName username");

  return successResponse(res, populated, "Xác nhận phiếu nhập thành công");
});

// Hoàn thành phiếu nhập (Keeper thực hiện nhập kho)
const complete = asyncHandler(async (req, res) => {
  const { USER_ROLES } = require("../config/constant");
  const receipt = await GoodsReceipt.findById(req.params.id);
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
  const Warehouse = require("../models/Warehouse");
  const warehouse = await Warehouse.findById(receipt.warehouse);
  if (warehouse && warehouse.keeper) {
    if (
      warehouse.keeper.toString() !== req.user.id.toString() &&
      req.user.role !== USER_ROLES.ADMIN
    ) {
      return errorResponse(
        res,
        "Bạn không phải là thủ kho của kho này. Chỉ thủ kho được phân công mới có quyền thực hiện nhập kho",
        HTTP_STATUS.FORBIDDEN
      );
    }
  }

  // Cập nhật tồn kho
  for (const item of receipt.items) {
    const currentBalance = await InventoryCard.getCurrentBalance(
      item.product,
      receipt.warehouse
    );
    const newBalance = currentBalance + item.quantity;

    await InventoryCard.create({
      product: item.product,
      warehouse: receipt.warehouse,
      transactionDate: receipt.receiptDate,
      transactionType: TRANSACTION_TYPES.RECEIPT,
      referenceType: "GoodsReceipt",
      referenceId: receipt._id,
      referenceCode: receipt.code,
      quantityIn: item.quantity,
      quantityOut: 0,
      balance: newBalance,
      price: item.price,
      note: `Nhập kho từ ${
        receipt.sourceType === "SUPPLIER" ? "nhà cung cấp" : "phân xưởng"
      }`,
      createdBy: req.user.id,
    });

    await Product.findByIdAndUpdate(item.product, {
      $inc: { currentStock: item.quantity },
    });
  }

  receipt.status = GOODS_RECEIPT_STATUS.COMPLETED;
  receipt.keeper = req.user.id;
  await receipt.save();

  const populated = await GoodsReceipt.findById(receipt._id)
    .populate("warehouse", "name code type")
    .populate("supplier", "name code")
    .populate("workshop", "name code address phone")
    .populate("purchaseOrder", "code orderDate")
    .populate("createdBy", "fullName username")
    .populate("confirmedBy", "fullName username")
    .populate("keeper", "fullName username");

  return successResponse(res, populated, "Hoàn thành phiếu nhập thành công");
});

const deleteReceipt = asyncHandler(async (req, res) => {
  const receipt = await GoodsReceipt.findById(req.params.id);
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
    await InventoryCard.deleteMany({
      referenceType: "GoodsReceipt",
      referenceId: receipt._id,
    });

    // Trả tồn kho về: giảm số lượng đã tăng khi nhập
    for (const item of receipt.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { currentStock: -item.quantity },
      });
    }
  }

  await receipt.deleteOne();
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
