const mongoose = require("mongoose");

const agentSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập mã đại lý"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên đại lý"],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Email không hợp lệ"],
    },
    phone: {
      type: String,
      required: [true, "Vui lòng nhập số điện thoại"],
      trim: true,
      match: [/^[0-9]{10,11}$/, "Số điện thoại không hợp lệ"],
    },
    address: {
      type: String,
      required: [true, "Vui lòng nhập địa chỉ"],
      trim: true,
    },
    taxCode: {
      type: String,
      trim: true,
    },
    contractNumber: {
      type: String,
      trim: true,
    },
    contractDate: {
      type: Date,
    },
    representative: {
      name: {
        type: String,
        required: [true, "Vui lòng nhập tên người đại diện"],
        trim: true,
      },
      idCard: {
        type: String,
        required: [true, "Vui lòng nhập CMND/CCCD"],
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
    bankAccount: {
      bankName: String,
      accountNumber: String,
      accountHolder: String,
    },
    discountRate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    creditLimit: {
      type: Number,
      min: 0,
      default: 0,
    },
    currentDebt: {
      type: Number,
      default: 0,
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
// code đã có unique: true nên không cần index riêng
agentSchema.index({ name: "text" });
agentSchema.index({ contractNumber: 1 });
agentSchema.index({ isActive: 1 });

module.exports = mongoose.model("Agent", agentSchema);
