const InventorySheet = require("../models/inventorySheet.model");
const AuditLog = require("../models/auditLog.model");
const mongoose = require("mongoose");

const Asset = require("../models/asset.model");
const InventoryCheck = require("../models/inventoryCheck.model");
const XLSX = require("xlsx");

/**
 * POST /api/inventory-sheets
 * Tạo phiếu kiểm kê mới
 * name do người dùng đặt
 * areas: mảng khu vực
 * departments: mảng bộ phận
 */
// exports.createSheet = async (req, res) => {
//   try {
//     let { sheetCode, name, areas, departments, createdBy, note } = req.body;

//     // name bắt buộc (bạn tự đặt tên phiếu)
//     if (!name || !name.trim()) {
//       return res.status(400).json({ message: "name (tên phiếu) là bắt buộc" });
//     }

//     // sheetCode cũng nên có (để sau này tra cứu, in ấn)
//     if (!sheetCode || !sheetCode.trim()) {
//       return res
//         .status(400)
//         .json({ message: "sheetCode (mã phiếu) là bắt buộc" });
//     }

//     // Chuẩn hóa areas & departments về dạng mảng
//     if (!Array.isArray(areas)) {
//       areas = areas ? [areas] : [];
//     }
//     if (!Array.isArray(departments)) {
//       departments = departments ? [departments] : [];
//     }

//     // Loại bỏ phần tử rỗng, null
//     areas = areas.map((a) => (a || "").trim()).filter((a) => a !== "");
//     departments = departments
//       .map((d) => (d || "").trim())
//       .filter((d) => d !== "");

//     // Bắt buộc phải có ít nhất 1 khu vực hoặc 1 bộ phận
//     if (areas.length === 0 && departments.length === 0) {
//       return res.status(400).json({
//         message: "Phiếu phải có ít nhất 1 khu vực hoặc 1 bộ phận",
//       });
//     }

//     const sheet = new InventorySheet({
//       sheetCode: sheetCode.trim(),
//       name: name.trim(),
//       areas,
//       departments,
//       createdBy: createdBy || null,
//       note: note || null,
//       status: "in_progress", // hoặc 'draft' nếu bạn muốn tạo nháp trước
//     });

//     await sheet.save();

//     res.status(201).json(sheet);
//   } catch (err) {
//     console.error("createSheet error:", err);
//     // bắt lỗi trùng sheetCode (unique)
//     if (err.code === 11000) {
//       return res.status(400).json({
//         message: "sheetCode đã tồn tại, vui lòng dùng mã khác",
//       });
//     }
//     res.status(500).json({ message: "Server error", error: err.message });
//   }
// };

// ✅ CẬP NHẬT: Tạo phiếu + ghi audit log
exports.createSheet = async (req, res) => {
  try {
    let {
      sheetCode,
      name,
      factoryShortName,
      areas,
      departments,
      createdBy,
      note,
    } = req.body;

    // ... validation như cũ

    const sheet = new InventorySheet({
      sheetCode: sheetCode.trim(),
      name: name.trim(),
      factoryShortName: factoryShortName.trim(),
      areas,
      departments,
      createdBy: createdBy || null,
      note: note || null,
      status: "in_progress",
    });

    await sheet.save();

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "create",
      performedBy: req.user?.username || createdBy || "system",
      performedByName: req.user?.fullName,
      changes: {
        new: sheet.toObject(),
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.status(201).json(sheet);
  } catch (err) {
    console.error("createSheet error:", err);
    if (err.code === 11000) {
      return res.status(400).json({
        message: "sheetCode đã tồn tại, vui lòng dùng mã khác",
      });
    }
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
/**
 * GET /api/inventory-sheets
 * Lấy danh sách phiếu kiểm kê
 */
exports.getSheets = async (req, res) => {
  try {
    const sheets = await InventorySheet.find({ isDeleted: false }).sort({
      createdAt: -1,
    });
    res.json(sheets);
  } catch (err) {
    console.error("getSheets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/inventory-sheets/:id
 * Lấy chi tiết 1 phiếu
 */
exports.getSheetById = async (req, res) => {
  try {
    const sheet = await InventorySheet.findById(req.params.id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }
    res.json(sheet);
  } catch (err) {
    console.error("getSheetById error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ... các hàm createSheet, getSheets, getSheetById ở trên ...

/**
 * GET /api/inventory-sheets/:sheetId/assets
 * Lấy danh sách tài sản thuộc phiếu (lọc theo areas + departments trong phiếu)
 * Hỗ trợ search theo MTS (assetCode), tên tài sản, EPC
 * Query:
 *   - search: chuỗi tìm kiếm
 *   - onlyUnchecked=1: chỉ trả tài sản chưa kiểm kê
 */
exports.getSheetAssets = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { search, onlyUnchecked, status } = req.query;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    // 1. Lấy phiếu
    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // 2. Tạo điều kiện lọc tài sản theo areas + departments trong phiếu
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      // Phiếu không cấu hình khu vực/bộ phận nào
      return res.json([]);
    }

    // 3. Thêm điều kiện search (MTS / tên / EPC)
    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      assetQuery.$and = [
        {
          $or: [
            { assetCode: regex }, // Mã tài sản (MTS)
            { assetName: regex }, // Tên tài sản
            { epc: regex }, // EPC (nếu có dùng quét)
          ],
        },
      ];
    }

    // 4. Lấy tài sản
    const assets = await Asset.find(assetQuery).lean();

    if (assets.length === 0) {
      return res.json([]);
    }

    const assetIds = assets.map((a) => a._id);

    // 5. Lấy trạng thái kiểm kê cho các tài sản đó trong phiếu này
    const checks = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
    }).lean();

    const checkMap = {};
    checks.forEach((c) => {
      checkMap[c.assetId.toString()] = c;
    });

    // 6. Gộp dữ liệu tài sản + trạng thái kiểm kê
    let result = assets.map((a) => {
      const check = checkMap[a._id.toString()];
      return {
        _id: a._id,
        assetCode: a.assetCode,
        assetName: a.assetName,
        area: a.area,
        departmentCode: a.departmentCode,
        departmentName: a.departmentNameZh, // ⭐ trả về tên bộ phận
        epc: a.epc,
        checked: !!(check && check.checked),
        checkedBy: check ? check.checkedBy : null,
        checkedAt: check ? check.checkedAt : null,
      };
    });

    // 7. Nếu chỉ muốn hiện tài sản chưa kiểm kê
    if (String(onlyUnchecked) === "1" || status === "unchecked") {
      result = result.filter((item) => !item.checked);
    } else if (status === "checked") {
      result = result.filter((item) => item.checked);
    }

    res.json(result);
  } catch (err) {
    console.error("getSheetAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ... createSheet, getSheets, getSheetById, getSheetAssets ở trên ...

/**
 * GET /api/inventory-sheets/:sheetId/assets/grouped
 * Trả về 2 nhóm tài sản: đã kiểm kê & chưa kiểm kê
 */
exports.getSheetAssetsGrouped = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { search } = req.query;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Điều kiện lọc tài sản theo phiếu (y chang getSheetAssets)
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        checked: [],
        unchecked: [],
        totalChecked: 0,
        totalUnchecked: 0,
      });
    }

    // Search theo MTS / tên / EPC (optional)
    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      assetQuery.$and = [
        {
          $or: [{ assetCode: regex }, { assetName: regex }, { epc: regex }],
        },
      ];
    }

    const assets = await Asset.find(assetQuery).lean();
    if (assets.length === 0) {
      return res.json({
        checked: [],
        unchecked: [],
        totalChecked: 0,
        totalUnchecked: 0,
      });
    }

    const assetIds = assets.map((a) => a._id);

    const checks = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
    }).lean();

    const checkMap = {};
    checks.forEach((c) => {
      checkMap[c.assetId.toString()] = c;
    });

    // Gộp & chia nhóm
    const checked = [];
    const unchecked = [];

    assets.forEach((a) => {
      const check = checkMap[a._id.toString()];
      const item = {
        _id: a._id,
        assetCode: a.assetCode,
        assetName: a.assetName,
        area: a.area,
        departmentCode: a.departmentCode,
        departmentName: a.departmentNameZh,
        epc: a.epc,
        checked: !!(check && check.checked),
        checkedBy: check ? check.checkedBy : null,
        checkedAt: check ? check.checkedAt : null,
      };

      if (item.checked) {
        checked.push(item);
      } else {
        unchecked.push(item);
      }
    });

    res.json({
      checked,
      unchecked,
      totalChecked: checked.length,
      totalUnchecked: unchecked.length,
    });
  } catch (err) {
    console.error("getSheetAssetsGrouped error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getSheetSummary = async (req, res) => {
  try {
    const { sheetId } = req.params;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Điều kiện lọc tài sản giống getSheetAssets
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        totalAssets: 0,
        totalChecked: 0,
        totalUnchecked: 0,
      });
    }

    const assets = await Asset.find(assetQuery).select("_id").lean();
    const assetIds = assets.map((a) => a._id);

    if (assetIds.length === 0) {
      return res.json({
        totalAssets: 0,
        totalChecked: 0,
        totalUnchecked: 0,
      });
    }

    // Đếm số tài sản đã có dòng check trong InventoryCheck với checked = true
    const checkedCount = await InventoryCheck.countDocuments({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
      checked: true,
    });

    const totalAssets = assetIds.length;
    const totalChecked = checkedCount;
    const totalUnchecked = totalAssets - totalChecked;

    res.json({
      totalAssets,
      totalChecked,
      totalUnchecked,
    });
  } catch (err) {
    console.error("getSheetSummary error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/inventory-sheets/:sheetId/export?status=checked|unchecked
 * Xuất Excel danh sách tài sản trong phiếu:
 *  - status=checked   -> chỉ tài sản đã kiểm kê
 *  - status=unchecked -> chỉ tài sản chưa kiểm kê
 *  - không truyền     -> tất cả
 */
exports.exportSheetAssets = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { status } = req.query; // "checked" | "unchecked" | undefined

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // 1. Điều kiện lọc tài sản giống getSheetAssets
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      // Hiện tại phiếu lưu mã bộ phận (YSG92, YS11, ...)
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.status(400).json({
        message: "Phiếu không có cấu hình khu vực/bộ phận",
      });
    }

    // 2. Lấy tất cả tài sản thuộc phiếu
    const assets = await Asset.find(assetQuery).lean();
    if (assets.length === 0) {
      return res.status(400).json({
        message: "Không có tài sản nào trong phiếu để xuất",
      });
    }

    const assetIds = assets.map((a) => a._id);

    // 3. Lấy trạng thái kiểm kê cho các tài sản đó
    const checks = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
    }).lean();

    const checkMap = {};
    checks.forEach((c) => {
      checkMap[c.assetId.toString()] = c;
    });

    // 4. Gộp dữ liệu & lọc theo status (nếu có)
    let rows = assets.map((a) => {
      const check = checkMap[a._id.toString()];
      const checked = !!(check && check.checked);

      return {
        "Mã tài sản": a.assetCode || "",
        "Tên tài sản": a.assetName || "",
        "Khu vực": a.area || "",
        "Mã bộ phận": a.departmentCode || "",
        "Tên bộ phận": a.departmentNameZh || "",
        "Trạng thái kiểm kê": checked ? "Đã kiểm kê" : "Chưa kiểm kê",
        "Người kiểm kê": check && check.checkedBy ? check.checkedBy : "",
        "Thời gian kiểm kê":
          check && check.checkedAt
            ? new Date(check.checkedAt).toLocaleString("vi-VN")
            : "",
      };
    });

    if (status === "checked") {
      rows = rows.filter((r) => r["Trạng thái kiểm kê"] === "Đã kiểm kê");
    } else if (status === "unchecked") {
      rows = rows.filter((r) => r["Trạng thái kiểm kê"] === "Chưa kiểm kê");
    }

    if (rows.length === 0) {
      return res
        .status(400)
        .json({ message: "Không có dữ liệu phù hợp để xuất" });
    }

    // 5. Tạo file Excel
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "KiemKe");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    const safeCode = (sheet.sheetCode || "PHIEU").replace(
      /[^a-zA-Z0-9-_]/g,
      "_"
    );

    let suffix = "";
    if (status === "checked") suffix = "_DA_KIEM_KE";
    else if (status === "unchecked") suffix = "_CHUA_KIEM_KE";

    const filename = `${safeCode}${suffix}.xlsx`;

    // 6. Gửi file về client
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.send(buffer);
  } catch (err) {
    console.error("exportSheetAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PATCH /api/inventory-sheets/:id/lock
 * Khóa phiếu -> không cho kiểm kê thêm
 */
// ✅ CẬP NHẬT: Khóa phiếu + ghi audit log
exports.lockSheet = async (req, res) => {
  try {
    const { id } = req.params;

    const sheet = await InventorySheet.findById(id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    const oldStatus = sheet.status;
    sheet.status = "locked";
    await sheet.save();

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "lock",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: { status: oldStatus },
        new: { status: "locked" },
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã khóa phiếu", sheet });
  } catch (err) {
    console.error("lockSheet error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PATCH /api/inventory-sheets/:id/unlock
 * Mở khóa phiếu
 */
// ✅ CẬP NHẬT: Mở khóa phiếu + ghi audit log
exports.unlockSheet = async (req, res) => {
  try {
    const { id } = req.params;

    const sheet = await InventorySheet.findById(id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    const oldStatus = sheet.status;
    sheet.status = "in_progress";
    await sheet.save();

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "unlock",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: { status: oldStatus },
        new: { status: "in_progress" },
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã mở khóa phiếu", sheet });
  } catch (err) {
    console.error("unlockSheet error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * DELETE /api/inventory-sheets/:id
 * Xóa mềm phiếu + xóa luôn dữ liệu kiểm kê của phiếu
 */
// ✅ CẬP NHẬT: Xóa phiếu + ghi audit log
exports.deleteSheet = async (req, res) => {
  try {
    const { id } = req.params;

    const sheet = await InventorySheet.findById(id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    const oldSheet = sheet.toObject();
    sheet.isDeleted = true;
    await sheet.save();

    await InventoryCheck.deleteMany({ sheetId: sheet._id });

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "delete",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: oldSheet,
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã xóa phiếu (mềm)" });
  } catch (err) {
    console.error("deleteSheet error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/inventory-sheets/search
 * Query:
 *  - factory
 *  - fromDate
 *  - toDate
 *  - keyword (search sheetCode + name)
 */
exports.searchSheets = async (req, res) => {
  try {
    const { factory, fromDate, toDate, keyword } = req.query;

    const query = {
      isDeleted: false,
    };

    // 🔹 lọc theo xưởng
    if (factory) {
      query.factoryShortName = factory;
    }

    // 🔹 lọc theo thời gian tạo phiếu
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) {
        query.createdAt.$gte = new Date(fromDate + "T00:00:00.000Z");
      }
      if (toDate) {
        query.createdAt.$lte = new Date(toDate + "T23:59:59.999Z");
      }
    }

    // 🔹 tìm theo tên / mã
    if (keyword && keyword.trim()) {
      const regex = new RegExp(keyword.trim(), "i");
      query.$or = [{ sheetCode: regex }, { name: regex }];
    }

    const sheets = await InventorySheet.find(query).sort({ createdAt: -1 });

    res.json(sheets);
  } catch (err) {
    console.error("searchSheets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
