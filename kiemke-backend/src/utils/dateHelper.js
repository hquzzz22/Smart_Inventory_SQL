const moment = require("moment-timezone");

// Set timezone mặc định
moment.tz.setDefault(process.env.TIMEZONE || "Asia/Ho_Chi_Minh");

// Format ngày theo định dạng Việt Nam
const formatDate = (date, format = "DD/MM/YYYY") => {
  if (!date) return null;
  return moment(date).format(format);
};

// Format ngày giờ đầy đủ
const formatDateTime = (date) => {
  if (!date) return null;
  return moment(date).format("DD/MM/YYYY HH:mm:ss");
};

// Lấy ngày bắt đầu của ngày
const startOfDay = (date = new Date()) => {
  return moment(date).startOf("day").toDate();
};

// Lấy ngày kết thúc của ngày
const endOfDay = (date = new Date()) => {
  return moment(date).endOf("day").toDate();
};

// Lấy ngày bắt đầu tuần
const startOfWeek = (date = new Date()) => {
  return moment(date).startOf("week").toDate();
};

// Lấy ngày kết thúc tuần
const endOfWeek = (date = new Date()) => {
  return moment(date).endOf("week").toDate();
};

// Lấy ngày bắt đầu tháng
const startOfMonth = (date = new Date()) => {
  return moment(date).startOf("month").toDate();
};

// Lấy ngày kết thúc tháng
const endOfMonth = (date = new Date()) => {
  return moment(date).endOf("month").toDate();
};

// Lấy ngày bắt đầu quý
const startOfQuarter = (date = new Date()) => {
  return moment(date).startOf("quarter").toDate();
};

// Lấy ngày kết thúc quý
const endOfQuarter = (date = new Date()) => {
  return moment(date).endOf("quarter").toDate();
};

// Lấy ngày bắt đầu năm
const startOfYear = (date = new Date()) => {
  return moment(date).startOf("year").toDate();
};

// Lấy ngày kết thúc năm
const endOfYear = (date = new Date()) => {
  return moment(date).endOf("year").toDate();
};

// Cộng ngày
const addDays = (date, days) => {
  return moment(date).add(days, "days").toDate();
};

// Trừ ngày
const subtractDays = (date, days) => {
  return moment(date).subtract(days, "days").toDate();
};

// Tính số ngày giữa 2 ngày
const daysBetween = (startDate, endDate) => {
  return moment(endDate).diff(moment(startDate), "days");
};

// Kiểm tra ngày có hợp lệ không
const isValidDate = (date) => {
  return moment(date).isValid();
};

// Lấy khoảng thời gian theo type (cho báo cáo)
const getDateRange = (type, date = new Date()) => {
  const momentDate = moment(date);

  switch (type) {
    case "DAILY":
      return {
        startDate: momentDate.startOf("day").toDate(),
        endDate: momentDate.endOf("day").toDate(),
      };
    case "WEEKLY":
      return {
        startDate: momentDate.startOf("week").toDate(),
        endDate: momentDate.endOf("week").toDate(),
      };
    case "MONTHLY":
      return {
        startDate: momentDate.startOf("month").toDate(),
        endDate: momentDate.endOf("month").toDate(),
      };
    case "QUARTERLY":
      return {
        startDate: momentDate.startOf("quarter").toDate(),
        endDate: momentDate.endOf("quarter").toDate(),
      };
    case "YEARLY":
      return {
        startDate: momentDate.startOf("year").toDate(),
        endDate: momentDate.endOf("year").toDate(),
      };
    default:
      return {
        startDate: momentDate.startOf("month").toDate(),
        endDate: momentDate.endOf("month").toDate(),
      };
  }
};

// Chuyển đổi từ string sang Date
const parseDate = (dateString, format = "DD/MM/YYYY") => {
  return moment(dateString, format).toDate();
};

// So sánh 2 ngày
const isBefore = (date1, date2) => {
  return moment(date1).isBefore(moment(date2));
};

const isAfter = (date1, date2) => {
  return moment(date1).isAfter(moment(date2));
};

const isSame = (date1, date2, unit = "day") => {
  return moment(date1).isSame(moment(date2), unit);
};

module.exports = {
  formatDate,
  formatDateTime,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  startOfYear,
  endOfYear,
  addDays,
  subtractDays,
  daysBetween,
  isValidDate,
  getDateRange,
  parseDate,
  isBefore,
  isAfter,
  isSame,
};
