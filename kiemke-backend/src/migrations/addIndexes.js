/**
 * Simple migration script để tạo các index tối ưu cho truy vấn.
 *
 * Cách dùng:
 *   1. Đảm bảo đã set biến môi trường MONGODB_URI (hoặc sửa default bên dưới)
 *   2. Từ thư mục `kiemke-backend` chạy:
 *        node src/migrations/addIndexes.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Asset = require("../models/asset.model");
const InventoryCheck = require("../models/inventoryCheck.model");
const InventorySheet = require("../models/inventorySheet.model");

// Helper function để tạo index an toàn (bỏ qua nếu đã tồn tại)
async function createIndexSafe(collection, indexSpec, options) {
  try {
    // Kiểm tra xem index đã tồn tại chưa
    const existingIndexes = await collection.listIndexes().toArray();
    const indexKey = JSON.stringify(indexSpec);

    // Kiểm tra xem có index nào với cùng key không
    const exists = existingIndexes.some((idx) => {
      const existingKey = JSON.stringify(idx.key);
      return existingKey === indexKey;
    });

    if (exists) {
      console.log(`  ⚠ Index với key ${indexKey} đã tồn tại, bỏ qua`);
      return;
    }

    // Tạo index mới
    await collection.createIndex(indexSpec, options);
    console.log(`  ✓ ${options.name || "index"} ${JSON.stringify(indexSpec)}`);
  } catch (err) {
    // Nếu lỗi là index đã tồn tại với tên khác
    if (err.code === 85 || err.message?.includes("already exists")) {
      console.log(
        `  ⚠ Index đã tồn tại (có thể với tên khác), bỏ qua: ${JSON.stringify(
          indexSpec
        )}`
      );
      return;
    }
    throw err;
  }
}

async function addIndexes() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI không được cấu hình trong .env");
    }
    console.log("🔌 Connecting to MongoDB:", uri);
    await mongoose.connect(uri);
    console.log("✅ Connected to MongoDB");

    // ===== 1. ASSET INDEXES =====
    console.log("\n📦 Creating indexes for Asset collection...");

    // Index cho factoryShortName (thường dùng trong filter)
    await createIndexSafe(
      Asset.collection,
      { factoryShortName: 1 },
      { background: true, name: "idx_factory" }
    );

    // Index cho createdAt (dùng trong sort)
    await createIndexSafe(
      Asset.collection,
      { createdAt: -1 },
      { background: true, name: "idx_createdAt" }
    );

    // Index cho epc (dùng trong search)
    await createIndexSafe(
      Asset.collection,
      { epc: 1 },
      { background: true, name: "idx_epc" }
    );

    // Index cho partNumber (dùng trong search)
    await createIndexSafe(
      Asset.collection,
      { partNumber: 1 },
      { background: true, name: "idx_partNumber" }
    );

    // Compound index cho query theo khu vực + bộ phận
    await createIndexSafe(
      Asset.collection,
      { area: 1, departmentCode: 1 },
      { background: true, name: "idx_area_department" }
    );

    // Compound index cho query theo factory + area + department (query phổ biến)
    await createIndexSafe(
      Asset.collection,
      { factoryShortName: 1, area: 1, departmentCode: 1 },
      { background: true, name: "idx_factory_area_dept" }
    );

    // Text index cho search nhanh theo mã + tên tài sản (tùy chọn)
    await createIndexSafe(
      Asset.collection,
      {
        assetCode: "text",
        assetName: "text",
        epc: "text",
        partNumber: "text",
      },
      { background: true, name: "asset_text_search" }
    );

    // ===== 2. INVENTORYCHECK INDEXES =====
    console.log("\n📋 Creating indexes for InventoryCheck collection...");

    // Index cho sheetId (thường dùng trong query)
    await createIndexSafe(
      InventoryCheck.collection,
      { sheetId: 1 },
      { background: true, name: "idx_sheetId" }
    );

    // Index cho filter theo sheetId + checked (đã/ chưa kiểm kê)
    await createIndexSafe(
      InventoryCheck.collection,
      { sheetId: 1, checked: 1 },
      { background: true, name: "idx_sheet_checked" }
    );

    // ===== 3. INVENTORYSHEET INDEXES =====
    console.log("\n🧾 Creating indexes for InventorySheet collection...");

    // Index cho danh sách phiếu (không xóa + sort theo createdAt)
    await createIndexSafe(
      InventorySheet.collection,
      { isDeleted: 1, createdAt: -1 },
      { background: true, name: "idx_isDeleted_createdAt" }
    );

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
