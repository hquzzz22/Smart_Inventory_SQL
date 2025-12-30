const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    // Loại entity: asset, inventorySheet, inventoryCheck, extraScanned, user
    entityType: {
      type: String,
      enum: [
        "asset",
        "inventorySheet",
        "inventoryCheck",
        "extraScanned", // ✅ THÊM DÒNG NÀY
        "user",
      ],
      required: true,
      index: true,
    },

    // ID của entity bị thay đổi
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    // Hành động: create, update, delete, check, uncheck, lock, unlock, scan
    action: {
      type: String,
      enum: [
        "create",
        "update",
        "delete",
        "check",
        "uncheck",
        "lock",
        "unlock",
        "scan", // ✅ THÊM DÒNG NÀY (cho quét thừa)
      ],
      required: true,
      index: true,
    },

    // Người thực hiện
    performedBy: {
      type: String,
      required: true,
      index: true,
    },

    // Tên hiển thị của người thực hiện
    performedByName: {
      type: String,
    },

    // Thay đổi chi tiết
    changes: {
      old: mongoose.Schema.Types.Mixed, // Giá trị cũ
      new: mongoose.Schema.Types.Mixed, // Giá trị mới
    },

    // Metadata bổ sung
    metadata: {
      // IP address
      ipAddress: String,

      // User agent
      userAgent: String,

      // Thông tin thêm tùy theo từng action
      source: String, // "web", "api", "import", "mobile", "scanner"

      // Đối với asset
      assetCode: String,
      assetName: String,

      // Đối với sheet
      sheetCode: String,
      sheetName: String,

      // Đối với import
      fileName: String,
      rowNumber: Number,

      // ✅ THÊM: Đối với quét thừa
      epc: String,

      // Đối với user
      username: String,
      fullName: String,
      role: String,
      isActive: Boolean,
    },
  },
  {
    timestamps: true,
    collection: "auditLogs",
  }
);

// Index compound cho query nhanh
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ performedBy: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
