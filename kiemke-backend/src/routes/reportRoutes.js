const express = require("express");
const router = express.Router();
const reportController = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");
const { reportValidation, validate } = require("../middleware/validator");

router.use(protect);

router.get(
  "/inventory",
  ...reportValidation.getInventoryReport,
  validate,
  reportController.getInventoryReport
);
router.get(
  "/inventory/export",
  ...reportValidation.exportInventoryReport,
  validate,
  reportController.exportInventoryReport
);

module.exports = router;
