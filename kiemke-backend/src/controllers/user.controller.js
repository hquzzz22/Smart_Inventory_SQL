const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const AuditLog = require("../models/auditLog.model");

/**
 * GET /api/users
 * Lấy danh sách tất cả users (chỉ admin)
 */
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (err) {
    console.error("getAllUsers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/users/:id
 * Lấy thông tin chi tiết 1 user
 */
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-passwordHash");

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }

    res.json(user);
  } catch (err) {
    console.error("getUserById error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/users
 * Tạo user mới (chỉ admin)
 */
exports.createUser = async (req, res) => {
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

    const validRoles = ["viewer", "checker", "admin"];
    if (!validRoles.includes(role)) {
      role = "viewer";
    }

    const user = new User({
      username,
      passwordHash,
      fullName: fullName || "",
      role,
      isActive: true,
    });

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.passwordHash;

    // Audit log
    try {
      await AuditLog.create({
        entityType: "user",
        entityId: user._id,
        action: "create",
        performedBy: req.user?.username || "system",
        performedByName: req.user?.fullName,
        changes: {
          new: userResponse,
        },
        metadata: {
          source: "web",
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          isActive: user.isActive,
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        },
      });
    } catch (logErr) {
      console.error("Audit log createUser error (non-fatal):", logErr);
    }

    res.status(201).json({
      message: "Tạo user thành công",
      user: userResponse,
    });
  } catch (err) {
    console.error("createUser error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PUT /api/users/:id
 * Cập nhật thông tin user
 */
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, role, isActive, password } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }

    const oldUser = user.toObject();

    // Cập nhật các trường
    if (fullName !== undefined) user.fullName = fullName;
    if (role !== undefined) {
      const validRoles = ["viewer", "checker", "admin"];
      if (validRoles.includes(role)) {
        user.role = role;
      }
    }
    if (isActive !== undefined) user.isActive = isActive;

    // Nếu có password mới thì hash và cập nhật
    if (password && password.trim()) {
      user.passwordHash = await bcrypt.hash(password, 10);
    }

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.passwordHash;

    // Audit log
    try {
      const oldForLog = { ...oldUser };
      delete oldForLog.passwordHash;
      await AuditLog.create({
        entityType: "user",
        entityId: user._id,
        action: "update",
        performedBy: req.user?.username || "system",
        performedByName: req.user?.fullName,
        changes: {
          old: oldForLog,
          new: userResponse,
        },
        metadata: {
          source: "web",
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          isActive: user.isActive,
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        },
      });
    } catch (logErr) {
      console.error("Audit log updateUser error (non-fatal):", logErr);
    }

    res.json({
      message: "Cập nhật user thành công",
      user: userResponse,
    });
  } catch (err) {
    console.error("updateUser error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * DELETE /api/users/:id
 * Xóa user
 */
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Không cho phép xóa chính mình
    if (id === req.user.id) {
      return res.status(400).json({
        message: "Không thể xóa tài khoản của chính bạn",
      });
    }

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }

    const oldUser = user.toObject();
    delete oldUser.passwordHash;

    // Audit log
    try {
      await AuditLog.create({
        entityType: "user",
        entityId: user._id,
        action: "delete",
        performedBy: req.user?.username || "system",
        performedByName: req.user?.fullName,
        changes: {
          old: oldUser,
        },
        metadata: {
          source: "web",
          username: oldUser.username,
          fullName: oldUser.fullName,
          role: oldUser.role,
          isActive: oldUser.isActive,
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        },
      });
    } catch (logErr) {
      console.error("Audit log deleteUser error (non-fatal):", logErr);
    }

    res.json({ message: "Xóa user thành công" });
  } catch (err) {
    console.error("deleteUser error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PATCH /api/users/:id/toggle-active
 * Bật/tắt trạng thái active của user
 */
exports.toggleUserActive = async (req, res) => {
  try {
    const { id } = req.params;

    // Không cho phép deactivate chính mình
    if (id === req.user.id) {
      return res.status(400).json({
        message: "Không thể thay đổi trạng thái của chính bạn",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }

    const oldUser = user.toObject();

    user.isActive = !user.isActive;
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.passwordHash;

    // Audit log
    try {
      const oldForLog = { ...oldUser };
      delete oldForLog.passwordHash;
      await AuditLog.create({
        entityType: "user",
        entityId: user._id,
        action: "update",
        performedBy: req.user?.username || "system",
        performedByName: req.user?.fullName,
        changes: {
          old: oldForLog,
          new: userResponse,
        },
        metadata: {
          source: "web",
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          isActive: user.isActive,
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        },
      });
    } catch (logErr) {
      console.error("Audit log toggleUserActive error (non-fatal):", logErr);
    }

    res.json({
      message: `User đã được ${user.isActive ? "kích hoạt" : "vô hiệu hóa"}`,
      user: userResponse,
    });
  } catch (err) {
    console.error("toggleUserActive error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
