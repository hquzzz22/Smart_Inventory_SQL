const { HTTP_STATUS } = require("../config/constant");

// Format response thành công
const successResponse = (
  res,
  data,
  message = "Thành công",
  statusCode = HTTP_STATUS.OK
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
};

// Format response thất bại
const errorResponse = (
  res,
  message = "Có lỗi xảy ra",
  statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
  errors = null
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    timestamp: new Date().toISOString(),
  });
};

// Format response cho danh sách có phân trang
const paginatedResponse = (
  res,
  data,
  page,
  limit,
  total,
  message = "Thành công"
) => {
  const totalPages = Math.ceil(total / limit);

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    message,
    data,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    timestamp: new Date().toISOString(),
  });
};

// Format response khi tạo mới
const createdResponse = (res, data, message = "Tạo mới thành công") => {
  return res.status(HTTP_STATUS.CREATED).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
};

// Format response khi không tìm thấy
const notFoundResponse = (res, message = "Không tìm thấy dữ liệu") => {
  return res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    message,
    timestamp: new Date().toISOString(),
  });
};

// Format response khi không có quyền
const unauthorizedResponse = (res, message = "Không có quyền truy cập") => {
  return res.status(HTTP_STATUS.UNAUTHORIZED).json({
    success: false,
    message,
    timestamp: new Date().toISOString(),
  });
};

// Format response khi forbidden
const forbiddenResponse = (res, message = "Bị cấm truy cập") => {
  return res.status(HTTP_STATUS.FORBIDDEN).json({
    success: false,
    message,
    timestamp: new Date().toISOString(),
  });
};

module.exports = {
  successResponse,
  errorResponse,
  paginatedResponse,
  createdResponse,
  notFoundResponse,
  unauthorizedResponse,
  forbiddenResponse,
};
