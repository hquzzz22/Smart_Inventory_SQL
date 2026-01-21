const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { GOODS_ISSUE_STATUS, PAYMENT_STATUS } = require("../config/constant");

const GoodsIssue = sequelize.define(
  "GoodsIssue",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
      },
      set(value) {
        this.setDataValue("code", value?.trim().toUpperCase());
      },
    },
    warehouseId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Warehouses",
        key: "id",
      },
    },
    issueDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    issueType: {
      type: DataTypes.ENUM("PRODUCTION", "SALE"),
      allowNull: false,
    },
    agentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Agents",
        key: "id",
      },
    },
    productionOrderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "ProductionOrders",
        key: "id",
      },
    },
    salesOrder: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    salesOrderDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    receiver: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
      set(value) {
        this.setDataValue("receiver", value?.trim());
      },
    },
    receiverAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    receiverPhone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    contractNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    items: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    totalAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    discount: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    discountAmount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    finalAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    paymentStatus: {
      type: DataTypes.ENUM(...Object.values(PAYMENT_STATUS)),
      allowNull: false,
      defaultValue: PAYMENT_STATUS.UNPAID,
    },
    paidAmount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    paymentDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(GOODS_ISSUE_STATUS)),
      allowNull: false,
      // Mặc định: Chờ duyệt
      defaultValue: GOODS_ISSUE_STATUS.PENDING,
    },
    createdById: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    approvedById: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
    approvedDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    keeperId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
  },
  {
    tableName: "GoodsIssues",
    indexes: [
      { fields: ["warehouseId"] },
      { fields: ["agentId"] },
      { fields: ["status"] },
      { fields: ["paymentStatus"] },
      { fields: ["issueDate"] },
      { fields: ["code"], unique: true },
    ],
    hooks: {
      beforeSave: async (issue) => {
        // Tính tổng tiền
        if (issue.items && Array.isArray(issue.items) && issue.items.length > 0) {
          issue.totalAmount = issue.items.reduce((total, item) => {
            if (!item.amount && item.quantity && item.price) {
              item.amount = item.quantity * item.price;
            }
            return total + (parseFloat(item.amount) || 0);
          }, 0);
        } else {
          issue.totalAmount = 0;
        }

        // Tính chiết khấu
        issue.discountAmount = issue.totalAmount * ((parseFloat(issue.discount) || 0) / 100);

        // Tính tổng cuối cùng
        issue.finalAmount = issue.totalAmount - issue.discountAmount;

        // Cập nhật trạng thái thanh toán
        const paidAmount = parseFloat(issue.paidAmount) || 0;
        const finalAmount = parseFloat(issue.finalAmount) || 0;
        if (paidAmount >= finalAmount) {
          issue.paymentStatus = PAYMENT_STATUS.PAID;
        } else if (paidAmount > 0) {
          issue.paymentStatus = PAYMENT_STATUS.PARTIAL;
        } else {
          issue.paymentStatus = PAYMENT_STATUS.UNPAID;
        }

        // Xử lý các trường ObjectId rỗng
        if (issue.agentId === "" || issue.agentId === null) {
          issue.agentId = null;
        }
      },
    },
  }
);

module.exports = GoodsIssue;
