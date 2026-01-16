const mongoose = require("mongoose");
const { PURCHASE_ORDER_STATUS } = require("../config/constant");

const purchaseOrderSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập số đơn đặt hàng"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    // Loại đơn hàng: SUPPLIER (từ nhà cung cấp) hoặc AGENT (từ đại lý)
    orderType: {
      type: String,
      enum: ["SUPPLIER", "AGENT"],
      default: "SUPPLIER",
      required: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
    },
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: [true, "Vui lòng chọn kho nhập"],
    },
    // Kho nguồn (nếu là đơn hàng từ đại lý, lấy từ kho thành phẩm nào)
    sourceWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
    },
    orderDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    expectedDate: {
      type: Date,
      required: [true, "Vui lòng nhập ngày dự kiến nhận hàng"],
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
      enum: Object.values(PURCHASE_ORDER_STATUS),
      default: PURCHASE_ORDER_STATUS.PENDING,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedDate: {
      type: Date,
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
purchaseOrderSchema.index({ supplier: 1 });
purchaseOrderSchema.index({ agent: 1 });
purchaseOrderSchema.index({ warehouse: 1 });
purchaseOrderSchema.index({ sourceWarehouse: 1 });
purchaseOrderSchema.index({ orderType: 1 });
purchaseOrderSchema.index({ status: 1 });
purchaseOrderSchema.index({ orderDate: -1 });

// Xử lý dữ liệu trước khi save
purchaseOrderSchema.pre("save", async function () {
  // Xử lý các trường ObjectId rỗng
  if (this.supplier === "" || this.supplier === null) {
    this.supplier = undefined;
  }
  if (this.agent === "" || this.agent === null) {
    this.agent = undefined;
  }
  if (this.sourceWarehouse === "" || this.sourceWarehouse === null) {
    this.sourceWarehouse = undefined;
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

module.exports = mongoose.model("PurchaseOrder", purchaseOrderSchema);
