const mongoose = require("mongoose");

const workshopSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập mã phân xưởng"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên phân xưởng"],
      trim: true,
    },
    address: {
      type: String,
      required: [true, "Vui lòng nhập địa chỉ"],
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[0-9]{10,11}$/, "Số điện thoại không hợp lệ"],
    },
    manager: {
      name: {
        type: String,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
      },
    },
    description: {
      type: String,
      trim: true,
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
workshopSchema.index({ name: "text" });
workshopSchema.index({ isActive: 1 });

module.exports = mongoose.model("Workshop", workshopSchema);
