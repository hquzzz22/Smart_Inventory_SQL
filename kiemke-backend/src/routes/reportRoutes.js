const express = require("express");
const router = express.Router();
const reportController = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");
const reportValidation = require("../middleware/validator").reportValidation;

router.use(protect);

router.get(
  "/inventory",
  reportValidation.getInventoryReport,
  reportController.getInventoryReport
);
router.get(
  "/inventory/export",
  reportValidation.exportInventoryReport,
  reportController.exportInventoryReport
);

module.exports = router;
