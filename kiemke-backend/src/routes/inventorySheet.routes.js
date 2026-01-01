const express = require("express");
const sheetController = require("../controllers/inventorySheet.controller");
const { requireAuth, requireRole } = require("../middleware/auth.middleware");

const router = express.Router();

// Danh sách phiếu
router.get("/", requireAuth, sheetController.getSheets);

// Summary 1 phiếu (tổng, đã, chưa)
router.get(
  "/:sheetId/summary",
  // requireAuth,
  // requireRole("checker", "admin"),
  sheetController.getSheetSummary
);

// ✅ MỚI: Báo cáo theo phiếu (tổng tài sản trong phạm vi + breakdown theo nguồn kiểm kê)
router.get(
  "/:sheetId/report",
  requireAuth,
  requireRole("checker", "admin"),
  sheetController.getSheetReport
);

// ✅ Danh sách tài sản thiếu trong phiếu (chưa kiểm kê)
router.get(
  "/:sheetId/missing-assets",
  requireAuth,
  requireRole("checker", "admin"),
  sheetController.getMissingAssets
);

// ✅ Đối chiếu tài sản thiếu với tài sản quét thừa ở các phiếu khác
router.get(
  "/:sheetId/missing-matches",
  requireAuth,
  requireRole("checker", "admin"),
  sheetController.getMissingMatches
);

// ✅ Xác nhận một tài sản thiếu đã được kiểm kê dựa trên quét thừa
router.post(
  "/:sheetId/confirm-match",
  requireAuth,
  requireRole("checker", "admin"),
  sheetController.confirmMatch
);

// ✅ MỚI: Xác nhận tất cả tài sản thiếu có đối chiếu
router.post(
  "/:sheetId/confirm-match-all",
  requireAuth,
  requireRole("checker", "admin"),
  sheetController.confirmMatchAll
);

// Nhóm tài sản (nếu bạn đã thêm grouped)
router.get("/:sheetId/assets/grouped", sheetController.getSheetAssetsGrouped);

// Tìm kiếm phiếu (lọc theo xưởng, thời gian, keyword)
// ✅ BẮT BUỘC đăng nhập để còn lọc theo assignments cho checker
router.get("/search", requireAuth, sheetController.searchSheets);

// Danh sách tài sản theo phiếu (có filter)
router.get(
  "/:sheetId/assets",
  // requireAuth,
  // requireRole("checker", "admin"),
  sheetController.getSheetAssets
);

router.get(
  "/:sheetId/export",
  // requireAuth,
  // requireRole("checker", "admin"),
  sheetController.exportSheetAssets
);

// ✅ MỚI: GET /api/inventory-sheets/:sheetId/extra-scanned - Lấy danh sách quét thừa
router.get(
  "/:sheetId/extra-scanned",
  // requireAuth,
  // requireRole("checker", "admin"),
  sheetController.getExtraScannedAssets
);

// ✅ MỚI: DELETE /api/inventory-sheets/:sheetId/extra-scanned/:assetId - Xóa một quét thừa
router.delete(
  "/:sheetId/extra-scanned/:assetId",
  requireAuth,
  requireRole("checker", "admin"),
  sheetController.deleteExtraScanned
);

// ✅ MỚI: DELETE /api/inventory-sheets/:sheetId/extra-scanned - Xóa tất cả quét thừa
router.delete(
  "/:sheetId/extra-scanned",
  requireAuth,
  requireRole("checker", "admin"),
  sheetController.deleteAllExtraScanned
);

router.patch(
  "/:id/lock",
  requireAuth,
  requireRole("admin"),
  sheetController.lockSheet
);
router.patch(
  "/:id/unlock",
  requireAuth,
  requireRole("admin"),
  sheetController.unlockSheet
);
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  sheetController.deleteSheet
);

// ✅ Cập nhật phân công user (PHẢI ĐẶT TRƯỚC route /:id)
router.patch(
  "/:id/assignments",
  requireAuth,
  requireRole("admin"), // Chỉ admin mới được cập nhật phân công
  sheetController.updateAssignments
);

// Chi tiết 1 phiếu
router.get(
  "/:id",
  requireAuth, // ✅ Cần auth để kiểm tra quyền truy cập
  sheetController.getSheetById
);

// Tạo phiếu
router.post(
  "/",
  requireAuth, // ✅ Cần auth để lấy thông tin user phân công
  requireRole("admin", "checker"), // Chỉ admin và checker mới tạo được phiếu
  sheetController.createSheet
);

module.exports = router;
