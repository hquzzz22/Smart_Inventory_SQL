const User = require("../models/User");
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
  const query = {};

  if (search) {
    query.$or = [
      { username: { $regex: search, $options: "i" } },
      { fullName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  if (role) query.role = role;
  if (warehouse) query.warehouse = warehouse;

  const users = await User.find(query)
    .select("-password")
    .populate("warehouse", "name code")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await User.countDocuments(query);

  return successResponse(res, {
    users,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

// Lấy user theo ID
const getById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select("-password")
    .populate("warehouse", "name code");

  if (!user) {
    return errorResponse(res, "Không tìm thấy người dùng", HTTP_STATUS.NOT_FOUND);
  }

  return successResponse(res, user);
});

// Tạo user mới
const create = asyncHandler(async (req, res) => {
  const { username, password, fullName, email, phone, role, warehouse } = req.body;

  const existingUser = await User.findOne({
    $or: [{ username }, { email }],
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
    warehouse,
  });

  const userResponse = await User.findById(user._id)
    .select("-password")
    .populate("warehouse", "name code");

  return createdResponse(res, userResponse);
});

// Cập nhật user
const update = asyncHandler(async (req, res) => {
  const { fullName, email, phone, role, warehouse, password } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) {
    return errorResponse(res, "Không tìm thấy người dùng", HTTP_STATUS.NOT_FOUND);
  }

  // Kiểm tra email trùng lặp
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, "Email đã tồn tại", HTTP_STATUS.CONFLICT);
    }
  }

  // Cập nhật các trường thông tin
  if (fullName !== undefined) user.fullName = fullName;
  if (email !== undefined) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (role !== undefined) user.role = role;
  if (warehouse !== undefined) user.warehouse = warehouse;
  
  // Cập nhật password nếu có
  if (password && password.trim() !== "") {
    user.password = password;
  }

  await user.save();

  const userResponse = await User.findById(user._id)
    .select("-password")
    .populate("warehouse", "name code");

  return successResponse(res, userResponse);
});

// Xóa user
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return errorResponse(res, "Không tìm thấy người dùng", HTTP_STATUS.NOT_FOUND);
  }

  await user.deleteOne();

  return successResponse(res, null, "Xóa người dùng thành công");
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteUser,
};

