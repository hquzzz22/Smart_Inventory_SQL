const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { REPORT_TYPES } = require("../config/constant");

const InventoryReport = sequelize.define(
  "InventoryReport",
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
    reportType: {
      type: DataTypes.ENUM(...Object.values(REPORT_TYPES)),
      allowNull: false,
    },
    warehouseId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Warehouses",
        key: "id",
      },
    },
    startDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    endDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    items: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    summary: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {},
    },
    createdById: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "InventoryReports",
    indexes: [
      { fields: ["warehouseId"] },
      { fields: ["reportType"] },
      { fields: ["startDate", "endDate"] },
      { fields: ["createdAt"] },
      { fields: ["code"], unique: true },
    ],
  }
);

module.exports = InventoryReport;
