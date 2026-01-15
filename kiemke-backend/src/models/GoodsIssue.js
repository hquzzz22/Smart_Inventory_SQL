const mongoose = require("mongoose");
const { GOODS_ISSUE_STATUS, PAYMENT_STATUS } = require("../config/constant");

const goodsIssueSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập số phiếu xuất"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: [true, "Vui lòng chọn kho xuất"],
    },
    issueDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    // Đích xuất: cho sản xuất hoặc bán hàng
    issueType: {
      type: String,
      enum: ["PRODUCTION", "SALE"],
      required: true,
    },
    // Nếu là xuất bán hàng
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
    },
    // Nếu là xuất cho sản xuất (lệnh sản xuất từ ban giám đốc)
    productionOrder: {
      type: String,
      trim: true,
    },
    productionOrderDate: {
      type: Date,
    },
    // Nếu là xuất bán hàng (lệnh từ phòng kinh doanh)
    salesOrder: {
      type: String,
      trim: true,
    },
    salesOrderDate: {
      type: Date,
    },
    receiver: {
      type: String,
      required: [true, "Vui lòng nhập họ tên người nhận"],
      trim: true,
    },
    receiverAddress: {
      type: String,
      trim: true,
    },
    receiverPhone: {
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
    // Chiết khấu thương mại (nếu thanh toán ngay)
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    // Thanh toán
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.UNPAID,
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: Object.values(GOODS_ISSUE_STATUS),
      default: GOODS_ISSUE_STATUS.DRAFT,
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
goodsIssueSchema.index({ code: 1 });
goodsIssueSchema.index({ warehouse: 1 });
goodsIssueSchema.index({ agent: 1 });
goodsIssueSchema.index({ status: 1 });
goodsIssueSchema.index({ paymentStatus: 1 });
goodsIssueSchema.index({ issueDate: -1 });

// Tính toán trước khi save
goodsIssueSchema.pre("save", function (next) {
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

  // Tính chiết khấu
  this.discountAmount = this.totalAmount * ((this.discount || 0) / 100);

  // Tính tổng cuối cùng
  this.finalAmount = this.totalAmount - this.discountAmount;

  // Cập nhật trạng thái thanh toán
  if (this.paidAmount >= this.finalAmount) {
    this.paymentStatus = PAYMENT_STATUS.PAID;
  } else if (this.paidAmount > 0) {
    this.paymentStatus = PAYMENT_STATUS.PARTIAL;
  } else {
    this.paymentStatus = PAYMENT_STATUS.UNPAID;
  }

  // Xử lý các trường ObjectId rỗng
  if (this.agent === "" || this.agent === null) {
    this.agent = undefined;
  }

  next();
});

module.exports = mongoose.model("GoodsIssue", goodsIssueSchema);
