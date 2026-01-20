const express = require("express");
const router = express.Router();
const inventoryReportController = require("../controllers/inventoryReportController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get(
  "/movement",
  inventoryReportController.getInventoryMovementReport
);

router.get(
  "/warehouses",
  inventoryReportController.getWarehousesForReport
);

module.exports = router;























