const { User, Warehouse } = require("../models");
const { Op } = require("sequelize");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

// Lấy tất cả users
const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, role, warehouse } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { username: { [Op.like]: `%${search}%` } },
      { fullName: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
    ];
  }

  if (role) where.role = role;
  if (warehouse) where.warehouseId = warehouse;

  const offset = (page - 1) * limit;
  const { count, rows: users } = await User.findAndCountAll({
    where,
    attributes: { exclude: ["password", "refreshToken"] },
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [["createdAt", "DESC"]],
  });

  return successResponse(res, {
    users,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    total: count,
  });
});

// Lấy user theo ID
const getById = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id, {
    attributes: { exclude: ["password", "refreshToken"] },
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
  });

  if (!user) {
    return errorResponse(res, "Không tìm thấy người dùng", HTTP_STATUS.NOT_FOUND);
  }

  return successResponse(res, user);
});

// Tạo user mới
const create = asyncHandler(async (req, res) => {
  const { username, password, fullName, email, phone, role, warehouse } = req.body;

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

  const user = await User.create({
    username,
    password,
    fullName,
    email,
    phone,
    role,
    warehouseId: warehouse,
  });

  const userResponse = await User.findByPk(user.id, {
    attributes: { exclude: ["password", "refreshToken"] },
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
  });

  return createdResponse(res, userResponse);
});

// Cập nhật user
const update = asyncHandler(async (req, res) => {
  const { fullName, email, phone, role, warehouse, password } = req.body;

  const user = await User.findByPk(req.params.id);
  if (!user) {
    return errorResponse(res, "Không tìm thấy người dùng", HTTP_STATUS.NOT_FOUND);
  }

  // Kiểm tra email trùng lặp
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return errorResponse(res, "Email đã tồn tại", HTTP_STATUS.CONFLICT);
    }
  }

  // Cập nhật các trường thông tin
  const updateData = {};
  if (fullName !== undefined) updateData.fullName = fullName;
  if (email !== undefined) updateData.email = email;
  if (phone !== undefined) updateData.phone = phone;
  if (role !== undefined) updateData.role = role;
  if (warehouse !== undefined) updateData.warehouseId = warehouse;
  
  // Cập nhật password nếu có
  if (password && password.trim() !== "") {
    updateData.password = password;
  }

  await user.update(updateData);

  const userResponse = await User.findByPk(user.id, {
    attributes: { exclude: ["password", "refreshToken"] },
    include: [
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["name", "code"],
      },
    ],
  });

  return successResponse(res, userResponse);
});

// Xóa user
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) {
    return errorResponse(res, "Không tìm thấy người dùng", HTTP_STATUS.NOT_FOUND);
  }

  await user.destroy();

  return successResponse(res, null, "Xóa người dùng thành công");
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteUser,
};
