const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { PRODUCTION_ORDER_STATUS } = require("../config/constant");

const ProductionOrder = sequelize.define(
  "ProductionOrder",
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
      allowNull: true,
      references: {
        model: "Warehouses",
        key: "id",
      },
    },
    workshopId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Workshops",
        key: "id",
      },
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
    receiverPhone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    orderDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    expectedDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    finishedProducts: {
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
    status: {
      type: DataTypes.ENUM(...Object.values(PRODUCTION_ORDER_STATUS)),
      allowNull: false,
      // Mặc định: Đã duyệt (APPROVED) theo yêu cầu
      defaultValue: PRODUCTION_ORDER_STATUS.APPROVED,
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
    confirmedForFinishedProductInput: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    confirmedById: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
    confirmedDate: {
      type: DataTypes.DATE,
      allowNull: true,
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
    tableName: "ProductionOrders",
    indexes: [
      { fields: ["warehouseId"] },
      { fields: ["status"] },
      { fields: ["orderDate"] },
      { fields: ["workshopId"] },
      { fields: ["workshopId", "status"] },
      { fields: ["code"], unique: true },
    ],
    hooks: {
      beforeSave: async (order) => {
        // Tính tổng tiền từ danh sách thành phẩm
        if (
          order.finishedProducts &&
          Array.isArray(order.finishedProducts) &&
          order.finishedProducts.length > 0
        ) {
          order.totalAmount = order.finishedProducts.reduce((total, item) => {
            if (!item.amount && item.quantity && item.price) {
              item.amount = item.quantity * item.price;
            }
            return total + (parseFloat(item.amount) || 0);
          }, 0);
        } else {
          order.totalAmount = 0;
        }
      },
    },
  }
);

module.exports = ProductionOrder;
