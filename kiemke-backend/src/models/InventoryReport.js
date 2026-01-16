const mongoose = require("mongoose");
const { REPORT_TYPES } = require("../config/constant");

const inventoryReportSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập mã báo cáo"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    reportType: {
      type: String,
      enum: Object.values(REPORT_TYPES),
      required: true,
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        productCode: String,
        productName: String,
        unit: String,
        openingBalance: {
          type: Number,
          default: 0,
        },
        totalReceipt: {
          type: Number,
          default: 0,
        },
        totalIssue: {
          type: Number,
          default: 0,
        },
        closingBalance: {
          type: Number,
          default: 0,
        },
        price: Number,
        openingValue: Number,
        closingValue: Number,
      },
    ],
    summary: {
      totalProducts: {
        type: Number,
        default: 0,
      },
      totalOpeningValue: {
        type: Number,
        default: 0,
      },
      totalReceiptValue: {
        type: Number,
        default: 0,
      },
      totalIssueValue: {
        type: Number,
        default: 0,
      },
      totalClosingValue: {
        type: Number,
        default: 0,
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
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
inventoryReportSchema.index({ warehouse: 1 });
inventoryReportSchema.index({ reportType: 1 });
inventoryReportSchema.index({ startDate: 1, endDate: 1 });
inventoryReportSchema.index({ createdAt: -1 });

module.exports = mongoose.model("InventoryReport", inventoryReportSchema);
