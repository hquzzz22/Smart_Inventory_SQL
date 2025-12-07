const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const { createToken } = require("../middleware/auth.middleware");

/**
 * POST /api/auth/register
 * body: { username, password, fullName, role? }
 *
 * Gợi ý:
 *  - Trong thực tế, chỉ admin mới được tạo user (sau này chặn bằng requireRole('admin'))
 *  - Hiện tại để đơn giản có thể cho tạo tự do nhưng role mặc định = 'viewer'
 */
exports.register = async (req, res) => {
  try {
    let { username, password, fullName, role } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "username và password là bắt buộc" });
    }

    username = username.trim();
    if (!username) {
      return res.status(400).json({ message: "username không hợp lệ" });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ message: "username đã tồn tại" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Đảm bảo role chỉ nằm trong 3 loại, mặc định viewer
    const validRoles = ["viewer", "checker", "admin"];
    if (!validRoles.includes(role)) {
      role = "viewer";
    }

    const user = new User({
      username,
      passwordHash,
      fullName: fullName || "",
      role,
    });

    await user.save();

    const token = createToken(user);

    res.status(201).json({
      message: "Đăng ký thành công",
      user: {
        id: user._id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      },
      token,
    });
  } catch (err) {
    console.error("register error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/auth/login
 * body: { username, password }
 */
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user || !user.isActive) {
      return res
        .status(400)
        .json({ message: "Sai tài khoản hoặc tài khoản bị khóa" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(400).json({ message: "Sai mật khẩu" });
    }

    const token = createToken(user);

    res.json({
      message: "Đăng nhập thành công",
      user: {
        id: user._id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      },
      token,
    });
  } catch (err) {
    console.error("login error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/auth/me
 * header: Authorization: Bearer <token>
 */
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "_id username fullName role isActive createdAt"
    );
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }
    res.json({ user });
  } catch (err) {
    console.error("getMe error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
