const mongoose = require("mongoose");
const { TRANSACTION_TYPES } = require("../config/constant");

const inventoryCardSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
    },
    transactionDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    transactionType: {
      type: String,
      enum: Object.values(TRANSACTION_TYPES),
      required: true,
    },
    // Tham chiếu đến phiếu nhập hoặc phiếu xuất
    referenceType: {
      type: String,
      enum: ["GoodsReceipt", "GoodsIssue", "StockTaking", "Transfer"],
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "referenceType",
    },
    referenceCode: {
      type: String,
      trim: true,
    },
    quantityIn: {
      type: Number,
      default: 0,
      min: 0,
    },
    quantityOut: {
      type: Number,
      default: 0,
      min: 0,
    },
    balance: {
      type: Number,
      required: true,
      min: 0,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    note: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index để tối ưu truy vấn
inventoryCardSchema.index({ product: 1, warehouse: 1, transactionDate: -1 });
inventoryCardSchema.index({ product: 1, warehouse: 1 });
inventoryCardSchema.index({ transactionDate: -1 });
inventoryCardSchema.index({ referenceType: 1, referenceId: 1 });

// Đảm bảo unique cho mỗi sản phẩm trong kho
inventoryCardSchema.index({ product: 1, warehouse: 1 }, { unique: false });

// Static method để lấy số dư tồn kho hiện tại
inventoryCardSchema.statics.getCurrentBalance = async function (
  productId,
  warehouseId
) {
  const lastTransaction = await this.findOne({
    product: productId,
    warehouse: warehouseId,
  }).sort({ transactionDate: -1, createdAt: -1 });

  return lastTransaction ? lastTransaction.balance : 0;
};

// Static method để lấy lịch sử giao dịch theo kỳ
inventoryCardSchema.statics.getTransactionHistory = async function (
  productId,
  warehouseId,
  startDate,
  endDate
) {
  const query = {
    product: productId,
    warehouse: warehouseId,
  };

  if (startDate || endDate) {
    query.transactionDate = {};
    if (startDate) query.transactionDate.$gte = new Date(startDate);
    if (endDate) query.transactionDate.$lte = new Date(endDate);
  }

  return await this.find(query)
    .sort({ transactionDate: 1, createdAt: 1 })
    .populate("product", "code name unit")
    .populate("warehouse", "code name")
    .populate("createdBy", "fullName");
};

module.exports = mongoose.model("InventoryCard", inventoryCardSchema);
