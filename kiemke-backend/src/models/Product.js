const mongoose = require("mongoose");
const { UNITS } = require("../config/constant");

const productSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập mã hàng hóa"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên hàng hóa"],
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Vui lòng chọn danh mục"],
    },
    description: {
      type: String,
      trim: true,
    },
    unit: {
      type: String,
      enum: UNITS,
      required: [true, "Vui lòng chọn đơn vị tính"],
      default: "CAI",
    },
    price: {
      type: Number,
      required: [true, "Vui lòng nhập đơn giá"],
      min: [0, "Đơn giá phải lớn hơn 0"],
    },
    minStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: [true, "Vui lòng chọn kho"],
    },
    barcode: {
      type: String,
      trim: true,
      sparse: true,
    },
    qrCode: {
      type: String,
      trim: true,
    },
    specifications: {
      type: String,
      trim: true,
    },
    model: {
      type: String,
      trim: true,
    },
    manufacturer: {
      type: String,
      trim: true,
    },
    origin: {
      type: String,
      trim: true,
    },
    images: [
      {
        type: String,
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index để tối ưu query
// code đã có unique: true nên không cần index riêng
productSchema.index({ name: "text" });
productSchema.index({ category: 1 });
productSchema.index({ warehouse: 1 });
productSchema.index({ currentStock: 1 });
productSchema.index({ barcode: 1, sparse: true });

// Virtual để kiểm tra trạng thái tồn kho
productSchema.virtual("stockStatus").get(function () {
  if (this.currentStock <= this.minStock) {
    return "LOW";
  } else if (this.currentStock >= this.maxStock) {
    return "HIGH";
  }
  return "NORMAL";
});

// Middleware để validate minStock < maxStock
// Sử dụng async function để đồng nhất với các model khác
productSchema.pre("save", async function () {
  if (this.minStock > this.maxStock) {
    throw new Error("Mức tồn kho tối thiểu không được lớn hơn mức tối đa");
  }
});

// Cho phép sử dụng virtual khi chuyển sang JSON
productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Product", productSchema);
