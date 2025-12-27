/**
 * Simple migration script để tạo các index tối ưu cho truy vấn.
 *
 * Cách dùng:
 *   1. Đảm bảo đã set biến môi trường MONGODB_URI (hoặc sửa default bên dưới)
 *   2. Từ thư mục `kiemke-backend` chạy:
 *        node src/migrations/addIndexes.js
 */

const mongoose = require("mongoose");
const Asset = require("../models/asset.model");
const InventoryCheck = require("../models/inventoryCheck.model");
const InventorySheet = require("../models/inventorySheet.model");

async function addIndexes() {
  try {
    const uri =
      process.env.MONGODB_URI || "mongodb://localhost:27017/asset-inventory";
    console.log("🔌 Connecting to MongoDB:", uri);
    await mongoose.connect(uri);
    console.log("✅ Connected to MongoDB");

    // ===== 1. ASSET INDEXES =====
    console.log("\n📦 Creating indexes for Asset collection...");

    // Compound index cho query theo khu vực + bộ phận
    await Asset.collection.createIndex(
      { area: 1, departmentCode: 1 },
      { background: true, name: "idx_area_department" }
    );
    console.log("  ✓ idx_area_department { area: 1, departmentCode: 1 }");

    // Text index cho search nhanh theo mã + tên tài sản (tùy chọn)
    try {
      await Asset.collection.createIndex(
        { assetCode: "text", assetName: "text" },
        { background: true, name: "asset_text_search" }
      );
      console.log(
        "  ✓ asset_text_search { assetCode: 'text', assetName: 'text' }"
      );
    } catch (err) {
      if (err.code === 85) {
        // E11000 text index already exists
        console.log("  ⚠ Text index asset_text_search đã tồn tại, bỏ qua");
      } else {
        throw err;
      }
    }

    // ===== 2. INVENTORYCHECK INDEXES =====
    console.log("\n📋 Creating indexes for InventoryCheck collection...");

    // Index cho filter theo sheetId + checked (đã/ chưa kiểm kê)
    await InventoryCheck.collection.createIndex(
      { sheetId: 1, checked: 1 },
      { background: true, name: "idx_sheet_checked" }
    );
    console.log("  ✓ idx_sheet_checked { sheetId: 1, checked: 1 }");

    // ===== 3. INVENTORYSHEET INDEXES =====
    console.log("\n🧾 Creating indexes for InventorySheet collection...");

    // Index cho danh sách phiếu (không xóa + sort theo createdAt)
    await InventorySheet.collection.createIndex(
      { isDeleted: 1, createdAt: -1 },
      { background: true, name: "idx_isDeleted_createdAt" }
    );
    console.log("  ✓ idx_isDeleted_createdAt { isDeleted: 1, createdAt: -1 }");

    console.log("\n✅ All indexes created (or already existed).");
  } catch (err) {
    console.error("❌ Error while creating indexes:", err);
    throw err;
  } finally {
    await mongoose.connection.close();
    console.log("🔌 MongoDB connection closed");
  }
}

// Nếu chạy trực tiếp file này: node src/migrations/addIndexes.js
if (require.main === module) {
  addIndexes()
    .then(() => {
      console.log("✨ Migration done!");
      process.exit(0);
    })
    .catch(() => {
      process.exit(1);
    });
}

module.exports = { addIndexes };






























