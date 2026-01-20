const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { STOCK_TAKING_STATUS } = require("../config/constant");

const StockTaking = sequelize.define(
  "StockTaking",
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
    stockTakingDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    items: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    totalDifference: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    totalDifferenceValue: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(STOCK_TAKING_STATUS)),
      allowNull: false,
      defaultValue: STOCK_TAKING_STATUS.DRAFT,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    solution: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    team: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "StockTakings",
    indexes: [
      { fields: ["warehouseId"] },
      { fields: ["status"] },
      { fields: ["stockTakingDate"] },
      { fields: ["code"], unique: true },
    ],
    hooks: {
      beforeSave: async (stockTaking) => {
        stockTaking.totalDifference = 0;
        stockTaking.totalDifferenceValue = 0;

        if (stockTaking.items && Array.isArray(stockTaking.items)) {
          stockTaking.items.forEach((item) => {
            item.difference = (parseFloat(item.actualQuantity) || 0) - (parseFloat(item.systemQuantity) || 0);
            item.differenceValue = item.difference * (parseFloat(item.price) || 0);

            stockTaking.totalDifference += item.difference;
            stockTaking.totalDifferenceValue += item.differenceValue;
          });
        }
      },
    },
  }
);

// Virtual để kiểm tra có chênh lệch không (sẽ được xử lý ở application level)
StockTaking.prototype.getHasDifference = function () {
  return parseFloat(this.totalDifference) !== 0;
};

module.exports = StockTaking;
