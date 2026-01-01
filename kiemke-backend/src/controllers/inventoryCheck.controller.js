const mongoose = require("mongoose");
const InventoryCheck = require("../models/inventoryCheck.model");
const InventorySheet = require("../models/inventorySheet.model");
const Asset = require("../models/asset.model");
const ExtraScanned = require("../models/extraScanned.model");
const AuditLog = require("../models/auditLog.model");

/**
 * POST /api/inventory-checks
 * Body:
 * {
 *   sheetId: "...",
 *   assetId: "...",
 *   checked: true/false,
 *   checkedBy: "mã NV" (optional)
 * }
 */
/**
 * POST /api/inventory-checks
 * Cập nhật trạng thái kiểm kê + ghi audit log
 */
exports.updateCheck = async (req, res) => {
  try {
    const { sheetId, assetId, checked, checkedBy } = req.body;

    if (
      !mongoose.isValidObjectId(sheetId) ||
      !mongoose.isValidObjectId(assetId)
    ) {
      return res
        .status(400)
        .json({ message: "sheetId hoặc assetId không hợp lệ" });
    }

    if (typeof checked !== "boolean") {
      return res.status(400).json({ message: "checked phải là boolean" });
    }

    // Lấy thông tin sheet và asset để ghi log
    const [sheet, asset] = await Promise.all([
      InventorySheet.findById(sheetId),
      Asset.findById(assetId),
    ]);

    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    if (!asset) {
      return res.status(404).json({ message: "Không tìm thấy tài sản" });
    }

    if (sheet.status === "locked") {
      return res
        .status(400)
        .json({ message: "Phiếu đã bị khóa, không thể chỉnh sửa kiểm kê" });
    }

    // ✅ Kiểm tra quyền: Nếu phiếu có assignments, chỉ user trong danh sách mới được cập nhật
    if (sheet.assignments && sheet.assignments.length > 0) {
      const currentUserId = req.user?._id?.toString();
      const currentUsername = req.user?.username;

      // Admin luôn được phép
      if (req.user?.role !== "admin") {
        // Kiểm tra xem user có trong danh sách assignments không
        const isAssigned = sheet.assignments.some(
          (assignment) =>
            assignment.userId?.toString() === currentUserId ||
            assignment.username === currentUsername
        );

        if (!isAssigned) {
          return res.status(403).json({
            message:
              "Bạn không có trong danh sách phân công, không thể cập nhật trạng thái kiểm kê trong phiếu này",
          });
        }
      }
    }

    // Lấy giá trị cũ (nếu có)
    const oldCheck = await InventoryCheck.findOne({ sheetId, assetId });

    const now = new Date();

    const doc = await InventoryCheck.findOneAndUpdate(
      { sheetId, assetId },
      {
        sheetId,
        assetId,
        checked,
        checkedBy: checked ? checkedBy : null,
        checkedAt: checked ? now : null,

        // ✅ Báo cáo: nguồn kiểm kê
        sourceType: checked ? "manual" : undefined,
        sourceSheetCodes: checked ? [] : undefined,

        // Khi uncheck thì xóa note và thông tin nguồn
        note: checked ? undefined : null,
        ...(checked
          ? {}
          : { sourceType: null, sourceSheetCodes: [], note: null }),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventoryCheck",
      entityId: doc._id,
      action: checked ? "check" : "uncheck",
      performedBy: req.user?.username || checkedBy || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: oldCheck ? oldCheck.toObject() : null,
        new: doc.toObject(),
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        assetCode: asset.assetCode,
        assetName: asset.assetName,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json(doc);
  } catch (err) {
    console.error("updateCheck error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ MỚI: POST /api/inventory-checks/batch-by-epc
 * Kiểm kê hàng loạt từ danh sách EPC
 * Body: {
 *   sheetId: "...",
 *   epcList: ["EPC1", "EPC2", ...],
 *   checked: true/false,
 *   checkedBy: "mã NV"
 * }
 */
exports.batchCheckByEpc = async (req, res) => {
  try {
    const { sheetId, epcList, checked = true, checkedBy } = req.body;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    if (!Array.isArray(epcList) || epcList.length === 0) {
      return res.status(400).json({ message: "epcList phải là mảng không rỗng" });
    }

    // Lấy thông tin sheet
    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    if (sheet.status === "locked") {
      return res
        .status(400)
        .json({ message: "Phiếu đã bị khóa, không thể chỉnh sửa kiểm kê" });
    }

    // ✅ Kiểm tra quyền: Nếu phiếu có assignments, chỉ user trong danh sách mới được cập nhật
    if (sheet.assignments && sheet.assignments.length > 0) {
      const currentUserId = req.user?._id?.toString();
      const currentUsername = req.user?.username;

      // Admin luôn được phép
      if (req.user?.role !== "admin") {
        // Kiểm tra xem user có trong danh sách assignments không
        const isAssigned = sheet.assignments.some(
          (assignment) =>
            assignment.userId?.toString() === currentUserId ||
            assignment.username === currentUsername
        );

        if (!isAssigned) {
          return res.status(403).json({
            message:
              "Bạn không có trong danh sách phân công, không thể cập nhật trạng thái kiểm kê trong phiếu này",
          });
        }
      }
    }

    // 1. Xác định danh sách assetIds thuộc phiếu (theo areas/departments)
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    let validAssetIds = [];
    if (assetQuery.$or.length > 0) {
      const validAssets = await Asset.find(assetQuery).select("_id").lean();
      validAssetIds = validAssets.map((a) => a._id);
    }

    // 2. Tìm các Asset theo EPC
    const assets = await Asset.find({
      epc: { $in: epcList },
    }).lean();

    if (assets.length === 0) {
      return res.json({
        success: 0,
        failed: epcList.length,
        extraScanned: 0,
        results: [],
        message: "Không tìm thấy tài sản nào với các EPC đã cung cấp",
      });
    }

    const assetMap = {};
    assets.forEach((a) => {
      if (a.epc) {
        assetMap[a.epc] = a;
      }
    });

    const now = new Date();
    const results = [];
    let successCount = 0;
    let failedCount = 0;
    let extraScannedCount = 0;

    // 3. Xử lý từng EPC
    for (const epc of epcList) {
      const asset = assetMap[epc];

      if (!asset) {
        results.push({
          epc,
          success: false,
          message: "Không tìm thấy tài sản với EPC này",
        });
        failedCount++;
        continue;
      }

      try {
        const isAssetInSheet = validAssetIds.some(
          (id) => id.toString() === asset._id.toString()
        );

        if (isAssetInSheet) {
          // ✅ Tài sản thuộc phiếu → Lưu vào InventoryCheck
          const oldCheck = await InventoryCheck.findOne({
            sheetId,
            assetId: asset._id,
          });

          const doc = await InventoryCheck.findOneAndUpdate(
            { sheetId, assetId: asset._id },
            {
              sheetId,
              assetId: asset._id,
              checked,
              checkedBy: checked ? checkedBy : null,
              checkedAt: checked ? now : null,
              sourceType: checked ? "scanner" : null,
              sourceSheetCodes: [],
              note: checked ? undefined : null,
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );

          // Ghi audit log
          await AuditLog.create({
            entityType: "inventoryCheck",
            entityId: doc._id,
            action: checked ? "check" : "uncheck",
            performedBy: req.user?.username || checkedBy || "system",
            performedByName: req.user?.fullName,
            changes: {
              old: oldCheck ? oldCheck.toObject() : null,
              new: doc.toObject(),
            },
            metadata: {
              source: "scanner",
              sheetCode: sheet.sheetCode,
              sheetName: sheet.name,
              assetCode: asset.assetCode,
              assetName: asset.assetName,
              epc: epc,
              ipAddress: req.ip,
              userAgent: req.get("user-agent"),
            },
          });

          results.push({
            epc,
            assetId: asset._id.toString(),
            assetCode: asset.assetCode,
            assetName: asset.assetName,
            success: true,
            type: "normal", // Thuộc phiếu
            message: "Kiểm kê thành công",
          });
          successCount++;
        } else {
          // ✅ Tài sản KHÔNG thuộc phiếu → Lưu vào ExtraScanned (quét thừa)
          try {
            await ExtraScanned.findOneAndUpdate(
              { sheetId, assetId: asset._id },
              {
                sheetId,
                assetId: asset._id,
                epc: epc,
                scannedBy: checkedBy || req.user?.username || "system",
                scannedAt: now,
              },
              { upsert: true, new: true, setDefaultsOnInsert: true }
            );

            // Ghi audit log cho quét thừa
            await AuditLog.create({
              entityType: "extraScanned",
              entityId: asset._id,
              action: "scan",
              performedBy: req.user?.username || checkedBy || "system",
              performedByName: req.user?.fullName,
              changes: {
                new: {
                  sheetId: sheet._id.toString(),
                  assetId: asset._id.toString(),
                  epc: epc,
                },
              },
              metadata: {
                source: "scanner",
                sheetCode: sheet.sheetCode,
                sheetName: sheet.name,
                assetCode: asset.assetCode,
                assetName: asset.assetName,
                epc: epc,
                ipAddress: req.ip,
                userAgent: req.get("user-agent"),
              },
            });

            results.push({
              epc,
              assetId: asset._id.toString(),
              assetCode: asset.assetCode,
              assetName: asset.assetName,
              success: true,
              type: "extra", // Quét thừa
              message: "Đã lưu vào quét thừa",
            });
            extraScannedCount++;
          } catch (err) {
            // Có thể bị duplicate nếu đã quét trước đó
            if (err.code === 11000) {
              results.push({
                epc,
                assetId: asset._id.toString(),
                assetCode: asset.assetCode,
                assetName: asset.assetName,
                success: true,
                type: "extra",
                message: "Đã tồn tại trong quét thừa",
              });
              extraScannedCount++;
            } else {
              throw err;
            }
          }
        }
      } catch (err) {
        console.error(`Error processing EPC ${epc}:`, err);
        results.push({
          epc,
          success: false,
          message: err.message || "Lỗi khi xử lý",
        });
        failedCount++;
      }
    }

    res.json({
      success: successCount,
      failed: failedCount,
      extraScanned: extraScannedCount, // ✅ Số lượng quét thừa
      total: epcList.length,
      results,
    });
  } catch (err) {
    console.error("batchCheckByEpc error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};