const { HTTP_STATUS, ERROR_MESSAGES } = require("../config/constant");
const { Op } = require("sequelize");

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
    const userWarehouseId = req.user.warehouseId || req.user.warehouse;
    if (userWarehouseId && userWarehouseId.toString() === warehouseId.toString()) {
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
const checkOwnership = (modelName) => {
  return async (req, res, next) => {
    try {
      const models = require("../models");
      const Model = models[modelName];

      if (!Model) {
        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
          success: false,
          message: `Model ${modelName} không tồn tại`,
        });
      }

      const doc = await Model.findByPk(req.params.id);

      if (!doc) {
        return res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: `${modelName} không tồn tại`,
        });
      }

      // Admin có thể làm mọi thứ
      if (req.user.role === "ADMIN") {
        return next();
      }

      // Kiểm tra createdBy
      const createdById = doc.createdById || doc.createdBy;
      const userId = req.user.id || req.user._id;
      
      if (createdById && createdById.toString() !== userId.toString()) {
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
