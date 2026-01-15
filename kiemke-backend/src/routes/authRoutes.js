

const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// Đăng ký
router.post("/register", authController.register);

// Đăng nhập
router.post("/login", authController.login);

// Đăng xuất
router.post("/logout", protect, authController.logout);

// Lấy thông tin user hiện tại
router.get("/me", protect, authController.getMe);

// Đổi mật khẩu
router.put("/change-password", protect, authController.changePassword);

// Refresh token
router.post("/refresh", authController.refreshToken);

module.exports = router;
