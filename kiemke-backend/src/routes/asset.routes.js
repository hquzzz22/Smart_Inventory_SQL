const express = require("express");
const assetController = require("../controllers/asset.controller");
const { requireAuth, requireRole } = require("../middleware/auth.middleware");

const router = express.Router();

// GET /api/assets/factories - Lấy danh sách nhà máy
router.get("/factories", assetController.getFactories);

// GET /api/assets/meta - Lấy meta tất cả
router.get("/meta", assetController.getMeta);

// GET /api/assets/meta/:factory - Lấy meta theo factory
router.get("/meta/:factory", assetController.getMetaByFactory);

// ✅ MỚI: GET /api/assets/export - Xuất tất cả tài sản theo filter
router.get("/export", assetController.exportAssets);

// GET /api/assets - Lấy danh sách tài sản (có phân trang)
router.get("/", assetController.getAssets);

// GET /api/assets/:id - Lấy 1 tài sản theo ID
router.get("/:id", assetController.getAssetById);

// POST /api/assets - Tạo tài sản mới (chỉ admin)
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  assetController.createAsset
);

// PUT /api/assets/:id - Cập nhật tài sản (chỉ admin)
router.put(
  "/:id",
  requireAuth,
  requireRole("admin"),
  assetController.updateAsset
);

// DELETE /api/assets/:id - Xóa tài sản (chỉ admin)
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  assetController.deleteAsset
);

module.exports = router;
