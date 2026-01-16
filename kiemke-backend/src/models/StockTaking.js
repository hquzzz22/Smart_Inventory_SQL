const mongoose = require("mongoose");
const { STOCK_TAKING_STATUS } = require("../config/constant");

const stockTakingSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập mã phiếu kiểm kê"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: [true, "Vui lòng chọn kho kiểm kê"],
    },
    stockTakingDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        systemQuantity: {
          type: Number,
          required: true,
          default: 0,
        },
        actualQuantity: {
          type: Number,
          required: true,
          default: 0,
        },
        difference: {
          type: Number,
          default: 0,
        },
        price: {
          type: Number,
          required: true,
        },
        differenceValue: {
          type: Number,
          default: 0,
        },
        note: String,
      },
    ],
    totalDifference: {
      type: Number,
      default: 0,
    },
    totalDifferenceValue: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: Object.values(STOCK_TAKING_STATUS),
      default: STOCK_TAKING_STATUS.DRAFT,
    },
    reason: {
      type: String,
      trim: true,
    },
    solution: {
      type: String,
      trim: true,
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
    team: [
      {
        member: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        role: {
          type: String,
          enum: ["LEADER", "MEMBER"],
        },
      },
    ],
    note: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index
// code đã có unique: true nên không cần index riêng
stockTakingSchema.index({ warehouse: 1 });
stockTakingSchema.index({ status: 1 });
stockTakingSchema.index({ stockTakingDate: -1 });

// Tính toán chênh lệch trước khi save
stockTakingSchema.pre("save", async function () {
  this.totalDifference = 0;
  this.totalDifferenceValue = 0;

  this.items.forEach((item) => {
    item.difference = item.actualQuantity - item.systemQuantity;
    item.differenceValue = item.difference * item.price;

    this.totalDifference += item.difference;
    this.totalDifferenceValue += item.differenceValue;
  });
});

// Virtual để kiểm tra có chênh lệch không
stockTakingSchema.virtual("hasDifference").get(function () {
  return this.totalDifference !== 0;
});

stockTakingSchema.set("toJSON", { virtuals: true });
stockTakingSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("StockTaking", stockTakingSchema);
