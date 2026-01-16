// Các hằng số của hệ thống

// Loại kho
const WAREHOUSE_TYPES = {
  NGUYEN_LIEU: "NGUYEN_LIEU", // Kho nguyên liệu
  NHIEN_LIEU: "NHIEN_LIEU", // Kho nhiên liệu
  PHU_TUNG: "PHU_TUNG", // Kho phụ tùng
  THANH_PHAM: "THANH_PHAM", // Kho thành phẩm
};

// Vai trò người dùng
const USER_ROLES = {
  ADMIN: "ADMIN", // Quản trị hệ thống
  MANAGER: "MANAGER", // Người quản lý kho
  WAREHOUSE_KEEPER: "WAREHOUSE_KEEPER", // Thủ kho
  ACCOUNTANT: "ACCOUNTANT", // Kế toán
  SALES: "SALES", // Bộ phận kinh doanh
  SUPPLY: "SUPPLY", // Phòng cung ứng
  DIRECTOR: "DIRECTOR", // Ban giám đốc
};

// Trạng thái đơn đặt hàng
const PURCHASE_ORDER_STATUS = {
  DRAFT: "DRAFT", // Nháp
  PENDING: "PENDING", // Chờ duyệt
  APPROVED: "APPROVED", // Đã duyệt
  ORDERED: "ORDERED", // Đã đặt hàng
  RECEIVED: "RECEIVED", // Đã nhận hàng
  CANCELLED: "CANCELLED", // Đã hủy
};

// Trạng thái lệnh sản xuất
const PRODUCTION_ORDER_STATUS = {
  DRAFT: "DRAFT", // Nháp
  PENDING: "PENDING", // Chờ duyệt
  APPROVED: "APPROVED", // Đã duyệt (ban giám đốc)
  IN_PROGRESS: "IN_PROGRESS", // Đang sản xuất
  COMPLETED: "COMPLETED", // Hoàn thành
  CANCELLED: "CANCELLED", // Đã hủy
};

// Trạng thái phiếu nhập kho
const GOODS_RECEIPT_STATUS = {
  DRAFT: "DRAFT", // Nháp
  PENDING: "PENDING", // Chờ xác nhận
  CONFIRMED: "CONFIRMED", // Đã xác nhận
  COMPLETED: "COMPLETED", // Hoàn thành
  CANCELLED: "CANCELLED", // Đã hủy
};

// Trạng thái phiếu xuất kho
const GOODS_ISSUE_STATUS = {
  DRAFT: "DRAFT", // Nháp
  PENDING: "PENDING", // Chờ duyệt
  APPROVED: "APPROVED", // Đã duyệt (chờ thủ kho xuất)
  IN_PROGRESS: "IN_PROGRESS", // Đang xuất
  COMPLETED: "COMPLETED", // Hoàn thành (thủ kho đã xuất)
  CANCELLED: "CANCELLED", // Đã hủy
};

// Trạng thái thanh toán
const PAYMENT_STATUS = {
  UNPAID: "UNPAID", // Chưa thanh toán
  PARTIAL: "PARTIAL", // Thanh toán một phần
  PAID: "PAID", // Đã thanh toán
};

// Loại giao dịch thẻ kho
const TRANSACTION_TYPES = {
  RECEIPT: "RECEIPT", // Nhập kho
  ISSUE: "ISSUE", // Xuất kho
  ADJUSTMENT: "ADJUSTMENT", // Điều chỉnh kiểm kê
  TRANSFER: "TRANSFER", // Chuyển kho
};

// Trạng thái kiểm kê
const STOCK_TAKING_STATUS = {
  DRAFT: "DRAFT", // Nháp
  IN_PROGRESS: "IN_PROGRESS", // Đang kiểm kê
  COMPLETED: "COMPLETED", // Hoàn thành
  APPROVED: "APPROVED", // Đã duyệt
};

// Loại báo cáo
const REPORT_TYPES = {
  DAILY: "DAILY", // Báo cáo ngày
  WEEKLY: "WEEKLY", // Báo cáo tuần
  MONTHLY: "MONTHLY", // Báo cáo tháng
  QUARTERLY: "QUARTERLY", // Báo cáo quý
  YEARLY: "YEARLY", // Báo cáo năm
};

// Đơn vị tính
const UNITS = [
  "KG", // Kilogram
  "G", // Gram
  "L", // Lít
  "ML", // Mililít
  "M", // Mét
  "M2", // Mét vuông
  "M3", // Mét khối
  "CAI", // Cái
  "HOP", // Hộp
  "THUNG", // Thùng
  "BICH", // Bịch
  "GOI", // Gói
  "CHIEC", // Chiếc
  "BO", // Bộ
  "TAM", // Tấm
];

// Mã lỗi HTTP
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
};

// Thông báo lỗi
const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: "Tên đăng nhập hoặc mật khẩu không đúng",
  UNAUTHORIZED: "Bạn không có quyền truy cập",
  TOKEN_EXPIRED: "Phiên đăng nhập đã hết hạn",
  USER_NOT_FOUND: "Không tìm thấy người dùng",
  PRODUCT_NOT_FOUND: "Không tìm thấy sản phẩm",
  WAREHOUSE_NOT_FOUND: "Không tìm thấy kho",
  INSUFFICIENT_STOCK: "Số lượng tồn kho không đủ",
  DUPLICATE_CODE: "Mã đã tồn tại trong hệ thống",
  INVALID_INPUT: "Dữ liệu đầu vào không hợp lệ",
};

module.exports = {
  WAREHOUSE_TYPES,
  USER_ROLES,
  PURCHASE_ORDER_STATUS,
  PRODUCTION_ORDER_STATUS,
  GOODS_RECEIPT_STATUS,
  GOODS_ISSUE_STATUS,
  PAYMENT_STATUS,
  TRANSACTION_TYPES,
  STOCK_TAKING_STATUS,
  REPORT_TYPES,
  UNITS,
  HTTP_STATUS,
  ERROR_MESSAGES,
};
