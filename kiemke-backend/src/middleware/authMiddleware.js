const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { HTTP_STATUS, ERROR_MESSAGES } = require("../config/constant");

// Middleware xác thực JWT token
const protect = async (req, res, next) => {
  try {
    let token;

    // Lấy token từ header Authorization
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    // Kiểm tra token có tồn tại không
    if (!token) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Vui lòng đăng nhập để truy cập",
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Tìm user và gán vào req
      const user = await User.findByPk(decoded.id, {
        attributes: { exclude: ["password", "refreshToken"] },
      });

      if (!user) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.USER_NOT_FOUND,
        });
      }

      // Kiểm tra user có active không
      if (!user.isActive) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: "Tài khoản đã bị vô hiệu hóa",
        });
      }

      req.user = user;
      next();
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.TOKEN_EXPIRED,
        });
      }

      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Token không hợp lệ",
      });
    }
  } catch (error) {
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Lỗi xác thực: " + error.message,
    });
  }
};

// Middleware kiểm tra optional auth (không bắt buộc đăng nhập)
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id, {
          attributes: { exclude: ["password", "refreshToken"] },
        });

        if (user && user.isActive) {
          req.user = user;
        }
      } catch (error) {
        // Token không hợp lệ hoặc hết hạn, tiếp tục như guest
      }
    }

    next();
  } catch (error) {
    next();
  }
};

module.exports = { protect, optionalAuth };
