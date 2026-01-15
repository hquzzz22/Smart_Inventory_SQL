const InventoryReport = require("../models/InventoryReport");
const InventoryCard = require("../models/InventoryCard");
const Product = require("../models/Product");
const {
  successResponse,
  errorResponse,
  createdResponse,
} = require("../utils/response");
const { HTTP_STATUS, REPORT_TYPES } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");
const ExcelJS = require("exceljs");

// Lấy báo cáo tồn kho
const getInventoryReport = asyncHandler(async (req, res) => {
  const { warehouse, startDate, endDate, reportType } = req.query;

  if (!startDate || !endDate) {
    return errorResponse(
      res,
      "Vui lòng cung cấp ngày bắt đầu và ngày kết thúc",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  // Lấy tất cả sản phẩm trong kho (nếu có)
  const query = {};
  if (warehouse) {
    query.warehouse = warehouse;
  }

  // Lấy tất cả sản phẩm
  const products = await Product.find(query).populate("warehouse", "name code");

  const reportItems = [];

  for (const product of products) {
    // Lấy tồn đầu kỳ (số dư trước ngày bắt đầu)
    const openingBalanceCard = await InventoryCard.findOne({
      product: product._id,
      warehouse: product.warehouse,
      transactionDate: { $lt: start },
    })
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(1);

    const openingBalance = openingBalanceCard
      ? openingBalanceCard.balance
      : product.currentStock || 0;

    // Lấy tổng nhập trong kỳ
    const receiptCards = await InventoryCard.find({
      product: product._id,
      warehouse: product.warehouse,
      transactionDate: { $gte: start, $lte: end },
      transactionType: "RECEIPT",
    });

    const totalReceipt = receiptCards.reduce(
      (sum, card) => sum + card.quantityIn,
      0
    );

    // Lấy tổng xuất trong kỳ
    const issueCards = await InventoryCard.find({
      product: product._id,
      warehouse: product.warehouse,
      transactionDate: { $gte: start, $lte: end },
      transactionType: "ISSUE",
    });

    const totalIssue = issueCards.reduce(
      (sum, card) => sum + card.quantityOut,
      0
    );

    // Tồn cuối kỳ
    const closingBalance = openingBalance + totalReceipt - totalIssue;

    // Lấy giá trung bình
    const avgPrice =
      receiptCards.length > 0
        ? receiptCards.reduce((sum, card) => sum + card.price, 0) /
          receiptCards.length
        : product.price || 0;

    reportItems.push({
      product: {
        _id: product._id,
        code: product.code,
        name: product.name,
        unit: product.unit,
      },
      openingBalance,
      totalReceipt,
      totalIssue,
      closingBalance,
      price: avgPrice,
      openingValue: openingBalance * avgPrice,
      closingValue: closingBalance * avgPrice,
    });
  }

  // Tính tổng hợp
  const summary = {
    totalProducts: reportItems.length,
    totalOpeningValue: reportItems.reduce(
      (sum, item) => sum + item.openingValue,
      0
    ),
    totalReceiptValue: reportItems.reduce(
      (sum, item) => sum + item.totalReceipt * item.price,
      0
    ),
    totalIssueValue: reportItems.reduce(
      (sum, item) => sum + item.totalIssue * item.price,
      0
    ),
    totalClosingValue: reportItems.reduce(
      (sum, item) => sum + item.closingValue,
      0
    ),
  };

  return successResponse(res, {
    reportType: reportType || REPORT_TYPES.MONTHLY,
    warehouse: warehouse || null,
    startDate: start,
    endDate: end,
    items: reportItems,
    summary,
  });
});

// Xuất báo cáo Excel
const exportInventoryReport = asyncHandler(async (req, res) => {
  const { warehouse, startDate, endDate, reportType } = req.query;

  if (!startDate || !endDate) {
    return errorResponse(
      res,
      "Vui lòng cung cấp ngày bắt đầu và ngày kết thúc",
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Lấy dữ liệu báo cáo
  const reportData = await getInventoryReportDataHelper(
    warehouse,
    startDate,
    endDate,
    reportType
  );

  // Tạo workbook Excel
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Báo cáo tồn kho");

  // Định dạng header
  worksheet.columns = [
    { header: "STT", key: "stt", width: 10 },
    { header: "Mã hàng", key: "code", width: 15 },
    { header: "Tên hàng", key: "name", width: 30 },
    { header: "Đơn vị", key: "unit", width: 10 },
    { header: "Tồn đầu kỳ", key: "openingBalance", width: 15 },
    { header: "Tổng nhập", key: "totalReceipt", width: 15 },
    { header: "Tổng xuất", key: "totalIssue", width: 15 },
    { header: "Tồn cuối kỳ", key: "closingBalance", width: 15 },
    { header: "Đơn giá", key: "price", width: 15 },
    { header: "Giá trị tồn đầu", key: "openingValue", width: 15 },
    { header: "Giá trị tồn cuối", key: "closingValue", width: 15 },
  ];

  // Thêm dữ liệu
  reportData.items.forEach((item, index) => {
    worksheet.addRow({
      stt: index + 1,
      code: item.product.code,
      name: item.product.name,
      unit: item.product.unit,
      openingBalance: item.openingBalance,
      totalReceipt: item.totalReceipt,
      totalIssue: item.totalIssue,
      closingBalance: item.closingBalance,
      price: item.price,
      openingValue: item.openingValue,
      closingValue: item.closingValue,
    });
  });

  // Thêm tổng hợp
  worksheet.addRow({});
  worksheet.addRow({
    stt: "TỔNG CỘNG",
    openingValue: reportData.summary.totalOpeningValue,
    closingValue: reportData.summary.totalClosingValue,
  });

  // Định dạng header
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE0E0E0" },
  };

  // Set response headers
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=bao-cao-ton-kho-${Date.now()}.xlsx`
  );

  // Ghi file Excel
  await workbook.xlsx.write(res);
  res.end();
});

// Helper function để lấy dữ liệu báo cáo
async function getInventoryReportDataHelper(
  warehouse,
  startDate,
  endDate,
  reportType
) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const query = {};
  if (warehouse) {
    query.warehouse = warehouse;
  }

  const products = await Product.find(query).populate("warehouse", "name code");

  const reportItems = [];

  for (const product of products) {
    const openingBalanceCard = await InventoryCard.findOne({
      product: product._id,
      warehouse: product.warehouse,
      transactionDate: { $lt: start },
    })
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(1);

    const openingBalance = openingBalanceCard
      ? openingBalanceCard.balance
      : product.currentStock || 0;

    const receiptCards = await InventoryCard.find({
      product: product._id,
      warehouse: product.warehouse,
      transactionDate: { $gte: start, $lte: end },
      transactionType: "RECEIPT",
    });

    const totalReceipt = receiptCards.reduce(
      (sum, card) => sum + card.quantityIn,
      0
    );

    const issueCards = await InventoryCard.find({
      product: product._id,
      warehouse: product.warehouse,
      transactionDate: { $gte: start, $lte: end },
      transactionType: "ISSUE",
    });

    const totalIssue = issueCards.reduce(
      (sum, card) => sum + card.quantityOut,
      0
    );

    const closingBalance = openingBalance + totalReceipt - totalIssue;

    const avgPrice =
      receiptCards.length > 0
        ? receiptCards.reduce((sum, card) => sum + card.price, 0) /
          receiptCards.length
        : product.price || 0;

    reportItems.push({
      product: {
        _id: product._id,
        code: product.code,
        name: product.name,
        unit: product.unit,
      },
      openingBalance,
      totalReceipt,
      totalIssue,
      closingBalance,
      price: avgPrice,
      openingValue: openingBalance * avgPrice,
      closingValue: closingBalance * avgPrice,
    });
  }

  const summary = {
    totalProducts: reportItems.length,
    totalOpeningValue: reportItems.reduce(
      (sum, item) => sum + item.openingValue,
      0
    ),
    totalReceiptValue: reportItems.reduce(
      (sum, item) => sum + item.totalReceipt * item.price,
      0
    ),
    totalIssueValue: reportItems.reduce(
      (sum, item) => sum + item.totalIssue * item.price,
      0
    ),
    totalClosingValue: reportItems.reduce(
      (sum, item) => sum + item.closingValue,
      0
    ),
  };

  return {
    reportType: reportType || REPORT_TYPES.MONTHLY,
    warehouse: warehouse || null,
    startDate: start,
    endDate: end,
    items: reportItems,
    summary,
  };
}

module.exports = {
  getInventoryReport,
  exportInventoryReport,
};
