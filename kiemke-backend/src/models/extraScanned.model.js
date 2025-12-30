const mongoose = require("mongoose");

const extraScannedSchema = new mongoose.Schema(
  {
    sheetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventorySheet",
      required: true,
      index: true,
    },
    assetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Asset",
      required: true,
      index: true,
    },
    epc: {
      type: String,
      required: true,
      index: true,
    },
    scannedBy: {
      type: String,
    },
    scannedAt: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
    },
  },
  {
    timestamps: true,
    collection: "extraScanned",
  }
);

// 1 tài sản chỉ được quét thừa 1 lần cho mỗi phiếu (tránh duplicate)
extraScannedSchema.index({ sheetId: 1, assetId: 1 }, { unique: true });
extraScannedSchema.index({ sheetId: 1, epc: 1 }, { unique: true });

module.exports = mongoose.model("ExtraScanned", extraScannedSchema);





































































































