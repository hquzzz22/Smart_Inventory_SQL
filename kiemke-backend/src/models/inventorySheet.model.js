const mongoose = require("mongoose");

const inventorySheetSchema = new mongoose.Schema(
  {
    // Mã phiếu, ví dụ: KK-2025-001
    sheetCode: { type: String, required: true, unique: true },

    // Tên phiếu
    name: { type: String, required: true },
    factoryShortName: {
      type: String,
      required: true,
      index: true, // ⭐ rất quan trọng cho search
    },

    // Nhiều khu vực
    areas: [{ type: String }], // ví dụ: ["YSL101-中仓区", "YSM105-报废仓"]

    // Nhiều bộ phận
    departments: [{ type: String }], // ví dụ: ["YS11", "YS12"]

    // Trạng thái phiếu

    // Người tạo phiếu
    createdBy: { type: String },

    // Ngày bắt đầu/kết thúc (nếu bạn muốn dùng)
    startDate: { type: Date },
    endDate: { type: Date },

    note: { type: String },

    // ✅ trạng thái phiếu
    status: {
      type: String,
      enum: ["in_progress", "locked"],
      default: "in_progress",
    },

    // ✅ xóa mềm
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: "inventorySheets",
  }
);

module.exports = mongoose.model("InventorySheet", inventorySheetSchema);
