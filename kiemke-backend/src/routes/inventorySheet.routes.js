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

// Nhóm tài sản (nếu bạn đã thêm grouped)
router.get("/:sheetId/assets/grouped", sheetController.getSheetAssetsGrouped);

router.get("/search", sheetController.searchSheets);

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

router.patch(
  "/:id/lock",
  // requireAuth,
  // requireRole("admin"),
  sheetController.lockSheet
);
router.patch(
  "/:id/unlock",
  // requireAuth,
  // requireRole("admin"),
  sheetController.unlockSheet
);
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  sheetController.deleteSheet
);

// Chi tiết 1 phiếu
router.get(
  "/:id",
  // requireAuth,
  // requireRole("checker", "admin"),
  sheetController.getSheetById
);

// Tạo phiếu
router.post(
  "/",
  // requireAuth,
  // requireRole("checker", "admin"),
  sheetController.createSheet
);

module.exports = router;
