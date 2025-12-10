const XLSX = require("xlsx");
const Asset = require("../models/asset.model");
const ImportHistory = require("../models/importHistory.model");
const AuditLog = require("../models/auditLog.model");

/**
 * POST /api/import/assets
 * Import tài sản từ Excel
 * Body: FormData với file Excel
 */
exports.importAssets = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Vui lòng chọn file Excel" });
    }

    const user = req.user;
    const fileName = req.file.originalname;

    // Đọc file Excel
    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    if (data.length === 0) {
      return res.status(400).json({ message: "File Excel không có dữ liệu" });
    }

    // Tạo import history
    const importHistory = new ImportHistory({
      fileName,
      importedBy: user.username,
      totalRows: data.length,
      status: "processing",
    });
    await importHistory.save();

    const errors = [];
    const successAssets = [];
    let successCount = 0;
    let errorCount = 0;

    // Mapping các cột Excel sang field trong model
    const fieldMapping = {
      "Mã tài sản": "assetCode",
      "Tên tài sản": "assetName",
      "Nhà máy": "factoryShortName",
      "Khu vực": "area",
      "Mã bộ phận": "departmentCode",
      "Tên bộ phận": "departmentNameZh",
      EPC: "epc",
      "Part Number": "partNumber",
      "Đặc điểm kỹ thuật": "specification",
      "Trạng thái": "assetStatus",
      "Nguồn gốc": "assetSource",
      "Ngày mua": "purchaseDate",
      "Giá trị ban đầu": "originalValue",
      "Tiền tệ": "currency",
      "Nhà sản xuất": "manufacturer",
    };

    // Xử lý từng dòng
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 2; // +2 vì Excel bắt đầu từ 1 và có header

      try {
        // Chuyển đổi dữ liệu từ Excel sang format của model
        const assetData = {};

        for (const [excelColumn, modelField] of Object.entries(fieldMapping)) {
          const value = row[excelColumn];

          if (value !== undefined && value !== null && value !== "") {
            // Xử lý đặc biệt cho một số field
            if (modelField === "purchaseDate") {
              // Chuyển đổi ngày từ Excel
              if (typeof value === "number") {
                // Excel date serial number
                const date = XLSX.SSF.parse_date_code(value);
                assetData[modelField] = new Date(
                  date.y,
                  date.m - 1,
                  date.d
                );
              } else if (typeof value === "string") {
                assetData[modelField] = new Date(value);
              }
            } else if (modelField === "originalValue") {
              assetData[modelField] = parseFloat(value);
            } else {
              assetData[modelField] = String(value).trim();
            }
          }
        }

        // Validate required fields
        if (!assetData.assetCode) {
          errors.push({
            row: rowNumber,
            field: "Mã tài sản",
            value: "",
            message: "Mã tài sản là bắt buộc",
          });
          errorCount++;
          continue;
        }

        if (!assetData.assetName) {
          errors.push({
            row: rowNumber,
            field: "Tên tài sản",
            value: "",
            message: "Tên tài sản là bắt buộc",
          });
          errorCount++;
          continue;
        }

        // Kiểm tra trùng mã tài sản
        const existingAsset = await Asset.findOne({
          assetCode: assetData.assetCode,
        });

        if (existingAsset) {
          errors.push({
            row: rowNumber,
            field: "Mã tài sản",
            value: assetData.assetCode,
            message: "Mã tài sản đã tồn tại trong hệ thống",
          });
          errorCount++;
          continue;
        }

        // Thêm thông tin người tạo
        assetData.createdBy = user.username;

        // Tạo tài sản mới
        const asset = new Asset(assetData);
        await asset.save();

        // Ghi audit log
        await AuditLog.create({
          entityType: "asset",
          entityId: asset._id,
          action: "create",
          performedBy: user.username,
          changes: {
            new: assetData,
          },
          metadata: {
            source: "import",
            fileName: fileName,
            rowNumber: rowNumber,
          },
        });

        successAssets.push(asset._id);
        successCount++;
      } catch (err) {
        console.error(`Error processing row ${rowNumber}:`, err);
        errors.push({
          row: rowNumber,
          field: "General",
          value: "",
          message: err.message || "Lỗi không xác định",
        });
        errorCount++;
      }
    }

    // Cập nhật import history
    importHistory.successCount = successCount;
    importHistory.errorCount = errorCount;
    importHistory.errors = errors;
    importHistory.importedAssets = successAssets;
    importHistory.status = errorCount === data.length ? "failed" : "completed";
    await importHistory.save();

    res.json({
      message: "Import hoàn tất",
      importId: importHistory._id,
      summary: {
        total: data.length,
        success: successCount,
        error: errorCount,
      },
      errors: errors.slice(0, 100), // Giới hạn 100 lỗi đầu tiên
      hasMoreErrors: errors.length > 100,
    });
  } catch (err) {
    console.error("importAssets error:", err);
    res.status(500).json({
      message: "Lỗi khi import file",
      error: err.message,
    });
  }
};

/**
 * GET /api/import/history
 * Lấy lịch sử import
 */
exports.getImportHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [histories, total] = await Promise.all([
      ImportHistory.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      ImportHistory.countDocuments(),
    ]);

    res.json({
      histories,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getImportHistory error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/import/history/:id
 * Lấy chi tiết 1 lần import
 */
exports.getImportById = async (req, res) => {
  try {
    const history = await ImportHistory.findById(req.params.id)
      .populate("importedAssets", "assetCode assetName")
      .lean();

    if (!history) {
      return res.status(404).json({ message: "Không tìm thấy lịch sử import" });
    }

    res.json(history);
  } catch (err) {
    console.error("getImportById error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/import/template
 * Download file Excel mẫu
 */
exports.downloadTemplate = async (req, res) => {
  try {
    const templateData = [
      {
        "Mã tài sản": "TS-001",
        "Tên tài sản": "Máy in HP LaserJet",
        "Nhà máy": "YS",
        "Khu vực": "YSL101-中仓区",
        "Mã bộ phận": "YS11",
        "Tên bộ phận": "行政部",
        EPC: "E280689400005003DB614D65",
        "Part Number": "HP-LJ-2035",
        "Đặc điểm kỹ thuật": "In A4, đen trắng",
        "Trạng thái": "Đang sử dụng",
        "Nguồn gốc": "Mua mới",
        "Ngày mua": "2024-01-15",
        "Giá trị ban đầu": 5000000,
        "Tiền tệ": "VND",
        "Nhà sản xuất": "HP",
      },
      {
        "Mã tài sản": "TS-002",
        "Tên tài sản": "Bàn làm việc gỗ",
        "Nhà máy": "YS",
        "Khu vực": "YSM105-报废仓",
        "Mã bộ phận": "YS12",
        "Tên bộ phận": "财务部",
        EPC: "",
        "Part Number": "",
        "Đặc điểm kỹ thuật": "1.2m x 0.6m",
        "Trạng thái": "Đang sử dụng",
        "Nguồn gốc": "Mua mới",
        "Ngày mua": "2024-02-20",
        "Giá trị ban đầu": 2000000,
        "Tiền tệ": "VND",
        "Nhà sản xuất": "Hòa Phát",
      },
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(templateData);

    // Tự động điều chỉnh độ rộng cột
    const colWidths = [
      { wch: 15 }, // Mã tài sản
      { wch: 30 }, // Tên tài sản
      { wch: 10 }, // Nhà máy
      { wch: 20 }, // Khu vực
      { wch: 12 }, // Mã bộ phận
      { wch: 20 }, // Tên bộ phận
      { wch: 25 }, // EPC
      { wch: 15 }, // Part Number
      { wch: 25 }, // Đặc điểm
      { wch: 15 }, // Trạng thái
      { wch: 12 }, // Nguồn gốc
      { wch: 12 }, // Ngày mua
      { wch: 15 }, // Giá trị
      { wch: 8 }, // Tiền tệ
      { wch: 15 }, // Nhà sản xuất
    ];
    ws["!cols"] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, "Template");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Template_Import_Tai_San.xlsx"'
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.send(buffer);
  } catch (err) {
    console.error("downloadTemplate error:", err);
    res.status(500).json({ message: "Server error" });
  }
};