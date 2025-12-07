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

module.exports = router;
