const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    // Loại entity: asset, inventorySheet, inventoryCheck, user
    entityType: {
      type: String,
      enum: ["asset", "inventorySheet", "inventoryCheck", "user"],
      required: true,
      index: true,
    },

    // ID của entity bị thay đổi
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    // Hành động: create, update, delete, check, uncheck, lock, unlock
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
      source: String, // "web", "api", "import", "mobile"
      
      // Đối với asset
      assetCode: String,
      assetName: String,
      
      // Đối với sheet
      sheetCode: String,
      sheetName: String,
      
      // Đối với import
      fileName: String,
      rowNumber: Number,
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