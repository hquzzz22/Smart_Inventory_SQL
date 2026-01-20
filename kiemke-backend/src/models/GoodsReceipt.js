const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { GOODS_RECEIPT_STATUS } = require("../config/constant");

const GoodsReceipt = sequelize.define(
  "GoodsReceipt",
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
    receiptDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    sourceType: {
      type: DataTypes.ENUM("SUPPLIER", "WORKSHOP"),
      allowNull: false,
    },
    supplierId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Suppliers",
        key: "id",
      },
    },
    workshopId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Workshops",
        key: "id",
      },
    },
    factoryInspection: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    factoryInspector: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    factoryInspectionDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    purchaseOrderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "PurchaseOrders",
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
    deliveryPerson: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
      set(value) {
        this.setDataValue("deliveryPerson", value?.trim());
      },
    },
    deliveryUnit: {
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
    status: {
      type: DataTypes.ENUM(...Object.values(GOODS_RECEIPT_STATUS)),
      allowNull: false,
      defaultValue: GOODS_RECEIPT_STATUS.DRAFT,
    },
    createdById: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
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
    tableName: "GoodsReceipts",
    indexes: [
      { fields: ["warehouseId"] },
      { fields: ["supplierId"] },
      { fields: ["purchaseOrderId"] },
      { fields: ["productionOrderId"] },
      { fields: ["status"] },
      { fields: ["receiptDate"] },
      { fields: ["code"], unique: true },
    ],
    hooks: {
      beforeSave: async (receipt) => {
        // Xử lý các trường ObjectId rỗng
        if (receipt.purchaseOrderId === "" || receipt.purchaseOrderId === null) {
          receipt.purchaseOrderId = null;
        }
        if (receipt.productionOrderId === "" || receipt.productionOrderId === null) {
          receipt.productionOrderId = null;
        }
        if (receipt.supplierId === "" || receipt.supplierId === null) {
          receipt.supplierId = null;
        }

        // Tính tổng tiền
        if (receipt.items && Array.isArray(receipt.items) && receipt.items.length > 0) {
          receipt.totalAmount = receipt.items.reduce((total, item) => {
            if (!item.amount && item.quantity && item.price) {
              item.amount = item.quantity * item.price;
            }
            return total + (parseFloat(item.amount) || 0);
          }, 0);
        } else {
          receipt.totalAmount = 0;
        }
      },
    },
  }
);

module.exports = GoodsReceipt;
