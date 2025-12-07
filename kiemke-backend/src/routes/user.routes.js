const express = require("express");
const userController = require("../controllers/user.controller");
const { requireAuth, requireRole } = require("../middleware/auth.middleware");

const router = express.Router();

// Tất cả routes đều yêu cầu admin
router.get("/", requireAuth, requireRole("admin"), userController.getAllUsers);
router.get(
  "/:id",
  requireAuth,
  requireRole("admin"),
  userController.getUserById
);
router.post("/", requireAuth, requireRole("admin"), userController.createUser);
router.put(
  "/:id",
  requireAuth,
  requireRole("admin"),
  userController.updateUser
);
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  userController.deleteUser
);
router.patch(
  "/:id/toggle-active",
  requireAuth,
  requireRole("admin"),
  userController.toggleUserActive
);

module.exports = router;
