const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { PURCHASE_ORDER_STATUS } = require("../config/constant");

const PurchaseOrder = sequelize.define(
  "PurchaseOrder",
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
    orderType: {
      type: DataTypes.ENUM("SUPPLIER", "AGENT"),
      allowNull: false,
      defaultValue: "SUPPLIER",
    },
    supplierId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Suppliers",
        key: "id",
      },
    },
    agentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Agents",
        key: "id",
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
    sourceWarehouseId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Warehouses",
        key: "id",
      },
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
    status: {
      type: DataTypes.ENUM(...Object.values(PURCHASE_ORDER_STATUS)),
      allowNull: false,
      defaultValue: PURCHASE_ORDER_STATUS.PENDING,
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
    tableName: "PurchaseOrders",
    indexes: [
      { fields: ["supplierId"] },
      { fields: ["agentId"] },
      { fields: ["warehouseId"] },
      { fields: ["sourceWarehouseId"] },
      { fields: ["orderType"] },
      { fields: ["status"] },
      { fields: ["orderDate"] },
      { fields: ["code"], unique: true },
    ],
    hooks: {
      beforeSave: async (order) => {
        // Xử lý các trường rỗng
        if (order.supplierId === "" || order.supplierId === null) {
          order.supplierId = null;
        }
        if (order.agentId === "" || order.agentId === null) {
          order.agentId = null;
        }
        if (order.sourceWarehouseId === "" || order.sourceWarehouseId === null) {
          order.sourceWarehouseId = null;
        }

        // Chỉ tính lại tổng tiền khi items thay đổi (tạo mới hoặc cập nhật danh sách mặt hàng)
        if (order.isNewRecord || order.changed("items")) {
          if (order.items && Array.isArray(order.items) && order.items.length > 0) {
            order.totalAmount = order.items.reduce((total, item) => {
              if (!item.amount && item.quantity && item.price) {
                item.amount = item.quantity * item.price;
              }
              return total + (parseFloat(item.amount) || 0);
            }, 0);
          } else {
            order.totalAmount = 0;
          }
        }
        // Nếu items không thay đổi, giữ nguyên totalAmount (tránh bị reset về 0 khi chỉ duyệt)
      },
    },
  }
);

module.exports = PurchaseOrder;
