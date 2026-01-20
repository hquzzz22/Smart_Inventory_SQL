const { User, Warehouse } = require("../models");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
  unauthorizedResponse,
} = require("../utils/response");
const { HTTP_STATUS, USER_ROLES } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

// Tạo JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

// Đăng ký
const register = asyncHandler(async (req, res) => {
  const { username, password, fullName, email, phone, role, warehouse } =
    req.body;

  // Kiểm tra các trường bắt buộc
  if (!username || !password || !fullName || !email) {
    return errorResponse(
      res,
      "Vui lòng điền đầy đủ thông tin bắt buộc",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Kiểm tra username đã tồn tại
  const existingUser = await User.findOne({
    where: {
      [Op.or]: [{ username }, { email }],
    },
  });

  if (existingUser) {
    return errorResponse(
      res,
      "Tên đăng nhập hoặc email đã tồn tại",
      HTTP_STATUS.CONFLICT
    );
  }

  // Kiểm tra JWT_SECRET
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set in environment variables");
    return errorResponse(
      res,
      "Cấu hình server chưa đúng",
      HTTP_STATUS.INTERNAL_SERVER_ERROR
    );
  }

  // Tạo user mới
  const user = await User.create({
    username,
    password,
    fullName,
    email,
    phone,
    role: role || USER_ROLES.WAREHOUSE_KEEPER,
    warehouseId: warehouse,
  });

  const token = generateToken(user.id);

  createdResponse(
    res,
    {
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        warehouse: user.warehouseId,
      },
      token,
    },
    "Đăng ký thành công"
  );
});

// Đăng nhập
const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  // Kiểm tra input
  if (!username || !password) {
    return errorResponse(
      res,
      "Vui lòng nhập tên đăng nhập và mật khẩu",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Tìm user và include password
  const user = await User.findOne({
    where: { username },
  });

  if (!user) {
    return unauthorizedResponse(res, "Tên đăng nhập hoặc mật khẩu không đúng");
  }

  // Kiểm tra password
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    return unauthorizedResponse(res, "Tên đăng nhập hoặc mật khẩu không đúng");
  }

  // Kiểm tra user có active không
  if (!user.isActive) {
    return unauthorizedResponse(res, "Tài khoản đã bị vô hiệu hóa");
  }

  // Cập nhật lastLogin
  await user.update({ lastLogin: new Date() });

  const token = generateToken(user.id);

  successResponse(
    res,
    {
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        warehouse: user.warehouseId,
      },
      token,
    },
    "Đăng nhập thành công"
  );
});

// Đăng xuất
const logout = asyncHandler(async (req, res) => {
  // Có thể thêm logic xóa refresh token ở đây nếu cần
  successResponse(res, null, "Đăng xuất thành công");
});

// Lấy thông tin user hiện tại
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    attributes: { exclude: ["password", "refreshToken"] },
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["code", "name", "type"],
      },
    ],
  });

  if (!user) {
    return errorResponse(
      res,
      "Không tìm thấy người dùng",
      HTTP_STATUS.NOT_FOUND
    );
  }

  successResponse(res, user, "Lấy thông tin thành công");
});

// Đổi mật khẩu
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return errorResponse(
      res,
      "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  if (newPassword.length < 6) {
    return errorResponse(
      res,
      "Mật khẩu mới phải có ít nhất 6 ký tự",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  const user = await User.findByPk(req.user.id);

  if (!user) {
    return errorResponse(
      res,
      "Không tìm thấy người dùng",
      HTTP_STATUS.NOT_FOUND
    );
  }

  // Kiểm tra mật khẩu hiện tại
  const isMatch = await user.comparePassword(currentPassword);

  if (!isMatch) {
    return unauthorizedResponse(res, "Mật khẩu hiện tại không đúng");
  }

  // Cập nhật mật khẩu mới
  await user.update({ password: newPassword });

  successResponse(res, null, "Đổi mật khẩu thành công");
});

// Refresh token
const refreshToken = asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return errorResponse(
      res,
      "Vui lòng cung cấp token",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user) {
      return unauthorizedResponse(
        res,
        "Token không hợp lệ - người dùng không tồn tại"
      );
    }

    if (!user.isActive) {
      return unauthorizedResponse(res, "Tài khoản đã bị vô hiệu hóa");
    }

    const newToken = generateToken(user.id);

    successResponse(res, { token: newToken }, "Refresh token thành công");
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return unauthorizedResponse(res, "Token đã hết hạn");
    }
    if (error.name === "JsonWebTokenError") {
      return unauthorizedResponse(res, "Token không hợp lệ");
    }
    throw error; // Re-throw để asyncHandler xử lý
  }
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  changePassword,
  refreshToken,
};
