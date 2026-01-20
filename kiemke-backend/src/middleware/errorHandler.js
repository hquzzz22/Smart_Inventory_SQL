const { HTTP_STATUS } = require("../config/constant");
const { Sequelize } = require("sequelize");

// Class để tạo custom error
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Middleware xử lý lỗi tổng thể
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log lỗi ra console trong development
  if (process.env.NODE_ENV === "development") {
    console.error("Error:", err);
  }

  // Sequelize validation error
  if (err instanceof Sequelize.ValidationError) {
    const messages = err.errors.map((e) => e.message);
    const message = messages.join(", ");
    error = new AppError(message, HTTP_STATUS.BAD_REQUEST);
  }

  // Sequelize unique constraint error
  if (err instanceof Sequelize.UniqueConstraintError) {
    const field = err.errors[0]?.path || "field";
    const value = err.errors[0]?.value || "";
    const message = `${field} "${value}" đã tồn tại trong hệ thống`;
    error = new AppError(message, HTTP_STATUS.CONFLICT);
  }

  // Sequelize foreign key constraint error
  if (err instanceof Sequelize.ForeignKeyConstraintError) {
    const message = "Không thể xóa do có dữ liệu liên quan";
    error = new AppError(message, HTTP_STATUS.BAD_REQUEST);
  }

  // Sequelize database error
  if (err instanceof Sequelize.DatabaseError) {
    const message = "Lỗi cơ sở dữ liệu";
    error = new AppError(message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }

  // CastError (cho trường hợp vẫn còn sử dụng)
  if (err.name === "CastError") {
    const message = "Không tìm thấy tài nguyên";
    error = new AppError(message, HTTP_STATUS.NOT_FOUND);
  }

  // Mongoose duplicate key (backward compatibility)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    const value = err.keyValue?.[field] || "";
    const message = `${field} "${value}" đã tồn tại trong hệ thống`;
    error = new AppError(message, HTTP_STATUS.CONFLICT);
  }

  // Mongoose validation error (backward compatibility)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    const message = messages.join(", ") || "Dữ liệu không hợp lệ";
    error = new AppError(message, HTTP_STATUS.BAD_REQUEST);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    const message = "Token không hợp lệ";
    error = new AppError(message, HTTP_STATUS.UNAUTHORIZED);
  }

  if (err.name === "TokenExpiredError") {
    const message = "Token đã hết hạn";
    error = new AppError(message, HTTP_STATUS.UNAUTHORIZED);
  }

  res.status(error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    message: error.message || "Lỗi server",
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
      error: err,
    }),
  });
};

// Middleware xử lý async errors
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Middleware xử lý 404
const notFound = (req, res, next) => {
  const error = new AppError(
    `Route ${req.originalUrl} không tồn tại`,
    HTTP_STATUS.NOT_FOUND
  );
  next(error);
};

module.exports = {
  AppError,
  errorHandler,
  asyncHandler,
  notFound,
};
