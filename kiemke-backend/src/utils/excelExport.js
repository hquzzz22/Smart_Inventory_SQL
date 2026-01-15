const ExcelJS = require("exceljs");
const { formatDate, formatDateTime } = require("./dateHelper");

// Export danh sách sản phẩm ra Excel
const exportProductsToExcel = async (products) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Danh sách sản phẩm");

  // Thiết lập tiêu đề
  worksheet.columns = [
    { header: "Mã hàng", key: "code", width: 15 },
    { header: "Tên hàng", key: "name", width: 30 },
    { header: "Danh mục", key: "category", width: 20 },
    { header: "Đơn vị", key: "unit", width: 10 },
    { header: "Đơn giá", key: "price", width: 15 },
    { header: "Tồn kho", key: "currentStock", width: 12 },
    { header: "Kho", key: "warehouse", width: 20 },
    { header: "Trạng thái", key: "status", width: 12 },
  ];

  // Style cho header
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD3D3D3" },
  };

  // Thêm dữ liệu
  products.forEach((product) => {
    worksheet.addRow({
      code: product.code,
      name: product.name,
      category: product.category?.name || "",
      unit: product.unit,
      price: product.price,
      currentStock: product.currentStock,
      warehouse: product.warehouse?.name || "",
      status: product.isActive ? "Hoạt động" : "Ngừng",
    });
  });

  return workbook;
};

// Export phiếu nhập kho ra Excel
const exportGoodsReceiptToExcel = async (receipt) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Phiếu nhập kho");

  // Tiêu đề phiếu
  worksheet.mergeCells("A1:F1");
  worksheet.getCell("A1").value = "PHIẾU NHẬP KHO";
  worksheet.getCell("A1").font = { size: 16, bold: true };
  worksheet.getCell("A1").alignment = {
    horizontal: "center",
    vertical: "middle",
  };

  // Thông tin phiếu
  worksheet.addRow([]);
  worksheet.addRow(["Số phiếu:", receipt.code]);
  worksheet.addRow(["Kho nhập:", receipt.warehouse?.name]);
  worksheet.addRow(["Ngày nhập:", formatDate(receipt.receiptDate)]);
  worksheet.addRow(["Người giao:", receipt.deliveryPerson]);
  worksheet.addRow(["Đơn vị:", receipt.deliveryUnit || ""]);
  worksheet.addRow([]);

  // Header bảng chi tiết
  const headerRow = worksheet.addRow([
    "STT",
    "Mã hàng",
    "Tên hàng",
    "ĐVT",
    "Số lượng",
    "Đơn giá",
    "Thành tiền",
  ]);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD3D3D3" },
  };

  // Chi tiết hàng hóa
  receipt.items.forEach((item, index) => {
    worksheet.addRow([
      index + 1,
      item.product?.code || "",
      item.product?.name || "",
      item.product?.unit || "",
      item.quantity,
      item.price,
      item.amount,
    ]);
  });

  // Tổng cộng
  worksheet.addRow([]);
  const totalRow = worksheet.addRow([
    "",
    "",
    "",
    "",
    "",
    "Tổng cộng:",
    receipt.totalAmount,
  ]);
  totalRow.font = { bold: true };

  // Định dạng cột
  worksheet.getColumn(5).numFmt = "#,##0";
  worksheet.getColumn(6).numFmt = "#,##0";
  worksheet.getColumn(7).numFmt = "#,##0";

  return workbook;
};

// Export báo cáo tồn kho ra Excel
const exportInventoryReportToExcel = async (report) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Báo cáo tồn kho");

  // Tiêu đề
  worksheet.mergeCells("A1:H1");
  worksheet.getCell("A1").value = "BÁO CÁO BIẾN ĐỘNG KHO HÀNG";
  worksheet.getCell("A1").font = { size: 16, bold: true };
  worksheet.getCell("A1").alignment = {
    horizontal: "center",
    vertical: "middle",
  };

  // Thông tin báo cáo
  worksheet.addRow([]);
  worksheet.addRow(["Mã báo cáo:", report.code]);
  worksheet.addRow(["Loại báo cáo:", report.reportType]);
  worksheet.addRow([
    "Từ ngày:",
    formatDate(report.startDate),
    "Đến ngày:",
    formatDate(report.endDate),
  ]);
  worksheet.addRow(["Kho:", report.warehouse?.name || "Tất cả"]);
  worksheet.addRow([]);

  // Header bảng
  const headerRow = worksheet.addRow([
    "STT",
    "Mã hàng",
    "Tên hàng",
    "ĐVT",
    "Tồn đầu",
    "Nhập",
    "Xuất",
    "Tồn cuối",
  ]);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD3D3D3" },
  };

  // Dữ liệu
  report.items.forEach((item, index) => {
    worksheet.addRow([
      index + 1,
      item.productCode,
      item.productName,
      item.unit,
      item.openingBalance,
      item.totalReceipt,
      item.totalIssue,
      item.closingBalance,
    ]);
  });

  // Định dạng số
  ["E", "F", "G", "H"].forEach((col) => {
    worksheet.getColumn(col).numFmt = "#,##0";
  });

  // Điều chỉnh độ rộng cột
  worksheet.columns.forEach((column) => {
    if (!column.width) {
      column.width = 15;
    }
  });

  return workbook;
};

// Export thẻ kho ra Excel
const exportInventoryCardToExcel = async (transactions, product, warehouse) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Thẻ kho");

  // Tiêu đề
  worksheet.mergeCells("A1:G1");
  worksheet.getCell("A1").value = "THẺ KHO";
  worksheet.getCell("A1").font = { size: 16, bold: true };
  worksheet.getCell("A1").alignment = {
    horizontal: "center",
    vertical: "middle",
  };

  // Thông tin
  worksheet.addRow([]);
  worksheet.addRow(["Tên hàng:", product.name]);
  worksheet.addRow(["Mã hàng:", product.code]);
  worksheet.addRow(["Đơn vị tính:", product.unit]);
  worksheet.addRow(["Kho:", warehouse.name]);
  worksheet.addRow([]);

  // Header
  const headerRow = worksheet.addRow([
    "Ngày",
    "Loại GD",
    "Số chứng từ",
    "Số lượng nhập",
    "Số lượng xuất",
    "Số lượng tồn",
    "Ghi chú",
  ]);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD3D3D3" },
  };

  // Dữ liệu giao dịch
  transactions.forEach((trans) => {
    worksheet.addRow([
      formatDate(trans.transactionDate),
      trans.transactionType,
      trans.referenceCode || "",
      trans.quantityIn,
      trans.quantityOut,
      trans.balance,
      trans.note || "",
    ]);
  });

  return workbook;
};

module.exports = {
  exportProductsToExcel,
  exportGoodsReceiptToExcel,
  exportInventoryReportToExcel,
  exportInventoryCardToExcel,
};
