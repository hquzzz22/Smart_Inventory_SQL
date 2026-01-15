const { HTTP_STATUS, ERROR_MESSAGES } = require("../config/constant");

// Middleware phân quyền theo role
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Vui lòng đăng nhập để truy cập",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: ERROR_MESSAGES.UNAUTHORIZED,
        requiredRoles: roles,
        yourRole: req.user.role,
      });
    }

    next();
  };
};

// Middleware kiểm tra quyền truy cập kho
const checkWarehouseAccess = (req, res, next) => {
  const { warehouseId } = req.params;

  // Admin và Manager có quyền truy cập tất cả kho
  if (["ADMIN", "MANAGER", "DIRECTOR"].includes(req.user.role)) {
    return next();
  }

  // Warehouse Keeper chỉ truy cập kho được phân công
  if (req.user.role === "WAREHOUSE_KEEPER") {
    if (req.user.warehouse && req.user.warehouse.toString() === warehouseId) {
      return next();
    }

    return res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      message: "Bạn không có quyền truy cập kho này",
    });
  }

  next();
};

// Middleware kiểm tra quyền sở hữu resource
const checkOwnership = (model) => {
  return async (req, res, next) => {
    try {
      const Model = require(`../models/${model}`);
      const doc = await Model.findById(req.params.id);

      if (!doc) {
        return res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: `${model} không tồn tại`,
        });
      }

      // Admin có thể làm mọi thứ
      if (req.user.role === "ADMIN") {
        return next();
      }

      // Kiểm tra createdBy
      if (
        doc.createdBy &&
        doc.createdBy.toString() !== req.user._id.toString()
      ) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: "Bạn không có quyền thao tác với tài nguyên này",
        });
      }

      next();
    } catch (error) {
      return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Lỗi kiểm tra quyền: " + error.message,
      });
    }
  };
};

module.exports = {
  authorize,
  checkWarehouseAccess,
  checkOwnership,
};
