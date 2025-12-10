const mongoose = require("mongoose");

const importHistorySchema = new mongoose.Schema(
  {
    fileName: { 
      type: String, 
      required: true 
    },
    importedBy: { 
      type: String, 
      required: true 
    },
    totalRows: { 
      type: Number, 
      default: 0 
    },
    successCount: { 
      type: Number, 
      default: 0 
    },
    errorCount: { 
      type: Number, 
      default: 0 
    },
    errors: [
      {
        row: Number,
        field: String,
        value: String,
        message: String,
      },
    ],
    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "processing",
    },
    importedAssets: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Asset",
      },
    ],
  },
  {
    timestamps: true,
    collection: "importHistories",
  }
);

module.exports = mongoose.model("ImportHistory", importHistorySchema);