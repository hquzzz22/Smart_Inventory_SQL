const express = require("express");
const multer = require("multer");
const importController = require("../controllers/import.controller");
const { requireAuth, requireRole } = require("../middleware/auth.middleware");

const router = express.Router();

// Cấu hình multer để xử lý file upload
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Chỉ chấp nhận file Excel (.xls, .xlsx)"));
    }
  },
});

// Download template
router.get("/template", importController.downloadTemplate);

// Import assets (chỉ admin)
router.post(
  "/assets",
  requireAuth,
  requireRole("admin"),
  upload.single("file"),
  importController.importAssets
);

// Lịch sử import
router.get(
  "/history",
  requireAuth,
  requireRole("admin"),
  importController.getImportHistory
);

// Chi tiết 1 lần import
router.get(
  "/history/:id",
  requireAuth,
  requireRole("admin"),
  importController.getImportById
);

module.exports = router;
