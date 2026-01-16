const mongoose = require("mongoose");
const { GOODS_RECEIPT_STATUS } = require("../config/constant");

const goodsReceiptSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập số phiếu nhập"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: [true, "Vui lòng chọn kho nhập"],
    },
    receiptDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    // Nguồn nhập: từ nhà cung cấp hoặc từ phân xưởng sản xuất
    sourceType: {
      type: String,
      enum: ["SUPPLIER", "WORKSHOP"],
      required: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
    },
    workshop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workshop",
    },
    // Đối với kho thành phẩm nhập từ phân xưởng: có kiểm tra nhà máy
    factoryInspection: {
      type: Boolean,
      default: false,
    },
    factoryInspector: {
      type: String,
      trim: true,
    },
    factoryInspectionDate: {
      type: Date,
    },
    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PurchaseOrder",
    },
    // Đối với kho thành phẩm nhập từ phân xưởng: có thể liên kết với lệnh sản xuất
    productionOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProductionOrder",
    },
    deliveryPerson: {
      type: String,
      required: [true, "Vui lòng nhập họ tên người giao"],
      trim: true,
    },
    deliveryUnit: {
      type: String,
      trim: true,
    },
    contractNumber: {
      type: String,
      trim: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: [1, "Số lượng phải lớn hơn 0"],
        },
        price: {
          type: Number,
          required: true,
          min: [0, "Đơn giá phải lớn hơn hoặc bằng 0"],
        },
        amount: {
          type: Number,
          required: true,
        },
        note: String,
      },
    ],
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: Object.values(GOODS_RECEIPT_STATUS),
      default: GOODS_RECEIPT_STATUS.DRAFT,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    confirmedDate: {
      type: Date,
    },
    keeper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    note: {
      type: String,
      trim: true,
    },
    attachments: [
      {
        fileName: String,
        fileUrl: String,
        uploadDate: Date,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Index
// code đã có unique: true nên không cần index riêng
goodsReceiptSchema.index({ warehouse: 1 });
goodsReceiptSchema.index({ supplier: 1 });
goodsReceiptSchema.index({ purchaseOrder: 1 });
goodsReceiptSchema.index({ productionOrder: 1 });
goodsReceiptSchema.index({ status: 1 });
goodsReceiptSchema.index({ receiptDate: -1 });

// Tính tổng tiền và xử lý dữ liệu trước khi save
goodsReceiptSchema.pre("save", async function () {
  // Xử lý các trường ObjectId rỗng - chuyển thành undefined
  if (this.purchaseOrder === "" || this.purchaseOrder === null) {
    this.purchaseOrder = undefined;
  }
  if (this.productionOrder === "" || this.productionOrder === null) {
    this.productionOrder = undefined;
  }
  if (this.supplier === "" || this.supplier === null) {
    this.supplier = undefined;
  }

  // Tính tổng tiền
  if (this.items && this.items.length > 0) {
    this.totalAmount = this.items.reduce((total, item) => {
      // Đảm bảo amount được tính nếu chưa có
      if (!item.amount && item.quantity && item.price) {
        item.amount = item.quantity * item.price;
      }
      return total + (item.amount || 0);
    }, 0);
  } else {
    this.totalAmount = 0;
  }
});

module.exports = mongoose.model("GoodsReceipt", goodsReceiptSchema);
