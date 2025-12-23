const express = require("express");
const checkController = require("../controllers/inventoryCheck.controller");
const { requireAuth, requireRole } = require("../middleware/auth.middleware");

const router = express.Router();

// POST /api/inventory-checks
router.post(
  "/",
  requireAuth,
  requireRole("checker", "admin"),
  checkController.updateCheck
);

// ✅ MỚI: POST /api/inventory-checks/batch-by-epc - Kiểm kê hàng loạt từ EPC
router.post(
  "/batch-by-epc",
  requireAuth,
  requireRole("checker", "admin"),
  checkController.batchCheckByEpc
);

module.exports = router;
