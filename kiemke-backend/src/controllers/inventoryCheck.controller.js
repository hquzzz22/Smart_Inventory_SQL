const mongoose = require("mongoose");
const InventoryCheck = require("../models/inventoryCheck.model");

exports.updateCheck = async (req, res) => {
  try {
    const { sheetId, assetId, checked, checkedBy } = req.body;
    // const { sheetId, assetId, checked, checkedBy } = req.body;

    // kiểm tra phiếu
    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }
    if (sheet.status === "locked") {
      return res
        .status(400)
        .json({ message: "Phiếu đã bị khóa, không thể chỉnh sửa kiểm kê" });
    }

    if (typeof checked !== "boolean") {
      return res.status(400).json({ message: "checked phải là boolean" });
    }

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

    res.json(doc);
  } catch (err) {
    console.error("updateCheck error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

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

    res.json(doc);
  } catch (err) {
    console.error("updateCheck error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
