const mongoose = require("mongoose");

const inventoryCheckSchema = new mongoose.Schema(
  {
    sheetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventorySheet",
      required: true,
      index: true,
    },
    assetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Asset",
      required: true,
      index: true,
    },
    checked: {
      type: Boolean,
      default: false,
    },
    checkedBy: {
      type: String,
    },
    checkedAt: {
      type: Date,
    },
    note: {
      type: String,
    },

    // ✅ Nguồn kiểm kê để phục vụ báo cáo
    // manual: tích/check từ UI (web)
    // scanner: quét EPC hàng loạt (batch-by-epc)
    // reconcile: xác nhận từ đối chiếu tài sản thiếu (confirm-match / confirm-match-all)
    sourceType: {
      type: String,
      enum: ["manual", "scanner", "reconcile"],
      default: "manual",
      index: true,
    },

    // ✅ Nếu là reconcile, lưu danh sách phiếu nguồn (sheetCode) để báo cáo
    sourceSheetCodes: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: "inventoryChecks",
  }
);

// 1 tài sản chỉ có 1 trạng thái cho mỗi phiếu
inventoryCheckSchema.index({ sheetId: 1, assetId: 1 }, { unique: true });

module.exports = mongoose.model("InventoryCheck", inventoryCheckSchema);
