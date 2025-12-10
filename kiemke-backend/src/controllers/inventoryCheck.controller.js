const mongoose = require("mongoose");
const InventoryCheck = require("../models/inventoryCheck.model");
const InventorySheet = require("../models/inventorySheet.model");
const Asset = require("../models/asset.model");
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
