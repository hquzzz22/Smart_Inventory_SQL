const mongoose = require("mongoose");
const { WAREHOUSE_TYPES } = require("../config/constant");

const warehouseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập mã kho"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên kho"],
      trim: true,
    },
    type: {
      type: String,
      enum: Object.values(WAREHOUSE_TYPES),
      required: [true, "Vui lòng chọn loại kho"],
    },
    description: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    capacity: {
      type: Number,
      min: 0,
      default: 0,
    },
    unit: {
      type: String,
      default: "M3",
    },
    // Cho phép tạo kho ban đầu mà chưa gán người quản lý/thủ kho
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    keeper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index
// code đã có unique: true nên không cần index riêng
warehouseSchema.index({ type: 1 });
warehouseSchema.index({ isActive: 1 });

// Virtual để lấy danh sách sản phẩm trong kho
warehouseSchema.virtual("products", {
  ref: "Product",
  localField: "_id",
  foreignField: "warehouse",
});

module.exports = mongoose.model("Warehouse", warehouseSchema);


