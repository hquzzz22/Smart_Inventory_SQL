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

  // Không cho phép chỉnh sửa khi đã hoàn thành
  if (oldReceipt.status === GOODS_RECEIPT_STATUS.COMPLETED) {
    return errorResponse(
      res,
      "Không thể chỉnh sửa phiếu nhập đã hoàn thành",
      HTTP_STATUS.BAD_REQUEST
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

  if (!wasCompleted && isNowCompleted) {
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
