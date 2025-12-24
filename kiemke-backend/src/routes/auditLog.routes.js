const express = require("express");
const auditLogController = require("../controllers/auditLog.controller");
const { requireAuth, requireRole } = require("../middleware/auth.middleware");

const router = express.Router();

// Tất cả routes đều yêu cầu đăng nhập

// Lấy danh sách audit logs (có filter)
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  auditLogController.getAuditLogs
);

// Thống kê audit logs (chỉ admin)
router.get(
  "/stats",
  requireAuth,
  requireRole("admin"),
  auditLogController.getAuditStats
);

// Lịch sử thay đổi của 1 tài sản
router.get(
  "/asset/:assetId",
  requireAuth,
  requireRole("admin"),
  auditLogController.getAssetHistory
);

// Lịch sử thay đổi của 1 phiếu kiểm kê
router.get(
  "/sheet/:sheetId",
  requireAuth,
  requireRole("admin"),
  auditLogController.getSheetHistory
);

// Xóa logs cũ (chỉ admin)
router.delete(
  "/cleanup",
  requireAuth,
  requireRole("admin"),
  auditLogController.cleanupOldLogs
);

module.exports = router;
