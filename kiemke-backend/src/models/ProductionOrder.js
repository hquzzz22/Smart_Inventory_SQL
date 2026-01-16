const mongoose = require("mongoose");
const { PRODUCTION_ORDER_STATUS } = require("../config/constant");

const productionOrderSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Vui lòng nhập số lệnh sản xuất"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    // Kho nguyên liệu/nhiên liệu/phụ tùng (kho sẽ xuất nguyên liệu để phục vụ sản xuất các thành phẩm)
    // Không bắt buộc vì có thể xuất từ nhiều kho khác nhau
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: false, // Không bắt buộc vì có thể xuất từ nhiều kho
    },
    // Phân xưởng/đơn vị sản xuất nhận hàng
    workshop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workshop",
      required: [true, "Vui lòng chọn phân xưởng/đơn vị sản xuất"],
    },
    // Người nhận tại phân xưởng
    receiver: {
      type: String,
      required: [true, "Vui lòng nhập họ tên người nhận"],
      trim: true,
    },
    receiverPhone: {
      type: String,
      trim: true,
    },
    orderDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    expectedDate: {
      type: Date,
      required: [true, "Vui lòng nhập ngày dự kiến xuất hàng"],
    },
    // Danh sách thành phẩm sẽ được sản xuất (để nhập vào kho thành phẩm)
    finishedProducts: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: [1, "Số lượng phải lớn hơn 0"],
        },
        price: {
          type: Number,
          required: true,
          min: [0, "Đơn giá phải lớn hơn hoặc bằng 0"],
        },
        amount: {
          type: Number,
          required: true,
        },
        note: String,
      },
    ],
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: Object.values(PRODUCTION_ORDER_STATUS),
      default: PRODUCTION_ORDER_STATUS.DRAFT,
    },
    // Người tạo lệnh (thường là SUPPLY hoặc MANAGER)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Người duyệt (ban giám đốc - DIRECTOR)
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedDate: {
      type: Date,
    },
    // Xác nhận cho nhập kho thành phẩm
    confirmedForFinishedProductInput: {
      type: Boolean,
      default: false,
    },
    // Người xác nhận cho nhập kho thành phẩm
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // Ngày xác nhận cho nhập kho thành phẩm
    confirmedDate: {
      type: Date,
    },
    note: {
      type: String,
      trim: true,
    },
    attachments: [
      {
        fileName: String,
        fileUrl: String,
        uploadDate: Date,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Index
productionOrderSchema.index({ warehouse: 1 });
productionOrderSchema.index({ status: 1 });
productionOrderSchema.index({ orderDate: -1 });
productionOrderSchema.index({ workshop: 1 });
productionOrderSchema.index({ workshop: 1, status: 1 });

// Xử lý dữ liệu trước khi save
productionOrderSchema.pre("save", async function () {
  // Tính tổng tiền từ danh sách thành phẩm
  if (this.finishedProducts && this.finishedProducts.length > 0) {
    this.totalAmount = this.finishedProducts.reduce((total, item) => {
      // Đảm bảo amount được tính nếu chưa có
      if (!item.amount && item.quantity && item.price) {
        item.amount = item.quantity * item.price;
      }
      return total + (item.amount || 0);
    }, 0);
  } else {
    this.totalAmount = 0;
  }
});

module.exports = mongoose.model("ProductionOrder", productionOrderSchema);
