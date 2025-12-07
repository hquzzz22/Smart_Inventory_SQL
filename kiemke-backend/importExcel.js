require("dotenv").config();
const mongoose = require("mongoose");
const XLSX = require("xlsx");
const Asset = require("./src/models/asset.model");

// ====== CONFIG ======
const MONGODB_URI = process.env.MONGODB_URI;
const EXCEL_FILE = "C:/data2.xlsx"; // đổi nếu bạn để chỗ khác
// ====================

async function importExcel() {
  try {
    console.log("🔄 Connecting MongoDB...");
    await mongoose.connect(MONGODB_URI);

    console.log("📄 Reading Excel file...");
    const workbook = XLSX.readFile(EXCEL_FILE);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    // Convert toàn bộ sheet → JSON
    const jsonData = XLSX.utils.sheet_to_json(sheet);

    console.log(`📦 Found ${jsonData.length} rows`);

    const assetsToInsert = [];

    jsonData.forEach((row, idx) => {
      assetsToInsert.push({
        printCount: row["Số lần in"],
        factoryShortName: row["Tên viết tắt nhà máy"],
        departmentCode: row["Mã bộ phận"],
        departmentNameZh: row["Tên bộ phận (tiếng Trung)"],
        assetStatus: row["Trạng thái tài sản"],
        assetSource: row["Nguồn gốc tài sản"],
        assetId: row["ID tài sản"],
        assetCode: row["Mã tài sản"],
        epc: row["EPC"],
        partNumber: row["Mã vật tư / Part number"],
        assetName: row["Tên Tài Sản"],
        specification: row["Đặc điểm kỹ thuật"],
        area: row["Khu vực"],
        purchaseDate: row["Ngày mua lại"]
          ? new Date(row["Ngày mua lại"])
          : null,
        originalValue: row["Giá trị ban đầu của tài sản"],
        currency: row["Tiền tệ"],
        manufacturer: row["nhà sản xuất"],
        createdBy: row["Người  tạo"],
      });
    });

    console.log("🗑️ Clearing old assets...");
    await Asset.deleteMany({});

    console.log("📝 Inserting new assets...");
    await Asset.insertMany(assetsToInsert);

    console.log("🎉 IMPORT DONE! Assets inserted:", assetsToInsert.length);

    process.exit(0);
  } catch (err) {
    console.error("❌ Import error:", err);
    process.exit(1);
  }
}

importExcel();
