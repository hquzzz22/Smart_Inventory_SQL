import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
// jspdf-autotable extends jsPDF prototype, so we just import it
import "jspdf-autotable";

const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("vi-VN");
};

export const exportInventoryMovementReportToExcel = (reportData, user) => {
  if (!reportData || !reportData.report || reportData.report.length === 0) {
    alert("Không có dữ liệu để xuất Excel");
    return;
  }

  try {
    // Tạo workbook mới
    const workbook = XLSX.utils.book_new();

    // Tạo worksheet
    const worksheetData = [];

    // Header báo cáo
    worksheetData.push(["BÁO CÁO BIẾN ĐỘNG KHO HÀNG"]);
    worksheetData.push([]);
    
    if (reportData.warehouse) {
      worksheetData.push(["Kho:", `${reportData.warehouse.code} - ${reportData.warehouse.name}`]);
    } else {
      worksheetData.push(["Kho:", "Tất cả các kho"]);
    }
    
    worksheetData.push([
      "Kỳ báo cáo:",
      `${formatDate(reportData.period.startDate)} - ${formatDate(reportData.period.endDate)}`,
    ]);
    worksheetData.push(["Ngày lập:", new Date().toLocaleDateString("vi-VN")]);
    worksheetData.push(["Người lập:", user?.fullName || user?.username || "-"]);
    worksheetData.push([]);

    // Tổng hợp
    if (reportData.summary) {
      worksheetData.push(["TỔNG HỢP"]);
      worksheetData.push(["Tổng số sản phẩm:", reportData.summary.totalProducts]);
      worksheetData.push(["Tổng tồn đầu kỳ:", reportData.summary.totalOpeningStock]);
      worksheetData.push(["Tổng nhập:", reportData.summary.totalReceipt]);
      worksheetData.push(["Tổng xuất:", reportData.summary.totalIssue]);
      worksheetData.push(["Tổng tồn cuối kỳ:", reportData.summary.totalClosingStock]);
      worksheetData.push([]);
    }

    // Header bảng
    const headers = [
      "STT",
      "Mã sản phẩm",
      "Tên sản phẩm",
      "Đơn vị tính",
      "Tồn đầu kỳ",
      "Tổng nhập",
      "Tổng xuất",
      "Tồn cuối kỳ",
    ];
    worksheetData.push(headers);

    // Dữ liệu
    reportData.report.forEach((item, index) => {
      worksheetData.push([
        index + 1,
        item.product?.code || "-",
        item.product?.name || "-",
        item.product?.unit || "-",
        item.openingStock || 0,
        item.totalReceipt || 0,
        item.totalIssue || 0,
        item.closingStock || 0,
      ]);
    });

    // Tạo worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Định dạng độ rộng cột
    worksheet["!cols"] = [
      { wch: 5 },  // STT
      { wch: 15 }, // Mã sản phẩm
      { wch: 30 }, // Tên sản phẩm
      { wch: 12 }, // Đơn vị tính
      { wch: 15 }, // Tồn đầu kỳ
      { wch: 15 }, // Tổng nhập
      { wch: 15 }, // Tổng xuất
      { wch: 15 }, // Tồn cuối kỳ
    ];

    // Thêm worksheet vào workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, "Báo cáo biến động kho");

    // Tạo tên file
    const warehouseName = reportData.warehouse
      ? `${reportData.warehouse.code}_${reportData.warehouse.name}`
      : "TatCaKho";
    const fileName = `BaoCaoBienDongKho_${warehouseName}_${formatDate(
      reportData.period.startDate
    ).replace(/\//g, "-")}_${formatDate(reportData.period.endDate).replace(
      /\//g,
      "-"
    )}.xlsx`;

    // Xuất file
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(blob, fileName);
  } catch (error) {
    console.error("Error exporting to Excel:", error);
    alert("Có lỗi xảy ra khi xuất Excel: " + error.message);
  }
};

export const exportInventoryMovementReportToPDF = (reportData, user) => {
  if (!reportData || !reportData.report || reportData.report.length === 0) {
    alert("Không có dữ liệu để xuất PDF");
    return;
  }

  try {
    // Tạo PDF mới (landscape cho bảng rộng)
    const doc = new jsPDF("landscape", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 10;

    // Header
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("BÁO CÁO BIẾN ĐỘNG KHO HÀNG", pageWidth / 2, yPosition, {
      align: "center",
    });
    yPosition += 8;

    // Thông tin báo cáo
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    
    if (reportData.warehouse) {
      doc.text(
        `Kho: ${reportData.warehouse.code} - ${reportData.warehouse.name}`,
        10,
        yPosition
      );
    } else {
      doc.text("Kho: Tất cả các kho", 10, yPosition);
    }
    yPosition += 5;

    doc.text(
      `Kỳ báo cáo: ${formatDate(reportData.period.startDate)} - ${formatDate(
        reportData.period.endDate
      )}`,
      10,
      yPosition
    );
    yPosition += 5;

    doc.text(
      `Ngày lập: ${new Date().toLocaleDateString("vi-VN")}`,
      10,
      yPosition
    );
    yPosition += 5;

    doc.text(
      `Người lập: ${user?.fullName || user?.username || "-"}`,
      10,
      yPosition
    );
    yPosition += 8;

    // Tổng hợp
    if (reportData.summary) {
      doc.setFont("helvetica", "bold");
      doc.text("TỔNG HỢP", 10, yPosition);
      yPosition += 5;
      doc.setFont("helvetica", "normal");

      const summaryText = [
        `Tổng số sản phẩm: ${reportData.summary.totalProducts}`,
        `Tổng tồn đầu kỳ: ${reportData.summary.totalOpeningStock.toLocaleString()}`,
        `Tổng nhập: ${reportData.summary.totalReceipt.toLocaleString()}`,
        `Tổng xuất: ${reportData.summary.totalIssue.toLocaleString()}`,
        `Tổng tồn cuối kỳ: ${reportData.summary.totalClosingStock.toLocaleString()}`,
      ];

      summaryText.forEach((text) => {
        doc.text(text, 10, yPosition);
        yPosition += 5;
      });
      yPosition += 5;
    }

    // Chuẩn bị dữ liệu cho bảng
    const tableData = reportData.report.map((item, index) => [
      index + 1,
      item.product?.code || "-",
      item.product?.name || "-",
      item.product?.unit || "-",
      (item.openingStock || 0).toLocaleString(),
      (item.totalReceipt || 0).toLocaleString(),
      (item.totalIssue || 0).toLocaleString(),
      (item.closingStock || 0).toLocaleString(),
    ]);

    // Tạo bảng
    doc.autoTable({
      startY: yPosition,
      head: [
        [
          "STT",
          "Mã sản phẩm",
          "Tên sản phẩm",
          "Đơn vị",
          "Tồn đầu kỳ",
          "Tổng nhập",
          "Tổng xuất",
          "Tồn cuối kỳ",
        ],
      ],
      body: tableData,
      theme: "grid",
      headStyles: {
        fillColor: [211, 211, 211],
        textColor: [0, 0, 0],
        fontStyle: "bold",
        fontSize: 9,
      },
      bodyStyles: {
        fontSize: 8,
      },
      columnStyles: {
        0: { cellWidth: 15 }, // STT
        1: { cellWidth: 25 }, // Mã sản phẩm
        2: { cellWidth: 50 }, // Tên sản phẩm
        3: { cellWidth: 20 }, // Đơn vị
        4: { cellWidth: 25, halign: "right" }, // Tồn đầu kỳ
        5: { cellWidth: 25, halign: "right" }, // Tổng nhập
        6: { cellWidth: 25, halign: "right" }, // Tổng xuất
        7: { cellWidth: 25, halign: "right" }, // Tồn cuối kỳ
      },
      margin: { top: yPosition, left: 10, right: 10 },
      styles: {
        overflow: "linebreak",
        cellPadding: 2,
      },
    });

    // Footer
    const finalY = doc.lastAutoTable.finalY || yPosition;
    doc.setFontSize(8);
    doc.text(
      `Báo cáo được tạo tự động bởi hệ thống quản lý kho - ${new Date().toLocaleDateString("vi-VN")}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: "center" }
    );

    // Tạo tên file
    const warehouseName = reportData.warehouse
      ? `${reportData.warehouse.code}_${reportData.warehouse.name}`
      : "TatCaKho";
    const fileName = `BaoCaoBienDongKho_${warehouseName}_${formatDate(
      reportData.period.startDate
    ).replace(/\//g, "-")}_${formatDate(reportData.period.endDate).replace(
      /\//g,
      "-"
    )}.pdf`;

    // Lưu file
    doc.save(fileName);
  } catch (error) {
    console.error("Error exporting to PDF:", error);
    alert("Có lỗi xảy ra khi xuất PDF: " + error.message);
  }
};


