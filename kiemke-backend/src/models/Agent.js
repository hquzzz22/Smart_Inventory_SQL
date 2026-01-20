const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Agent = sequelize.define(
  "Agent",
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
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
      set(value) {
        this.setDataValue("name", value?.trim());
      },
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isEmail: true,
      },
      set(value) {
        this.setDataValue("email", value?.trim().toLowerCase());
      },
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        is: /^[0-9]{10,11}$/,
      },
    },
    address: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
      set(value) {
        this.setDataValue("address", value?.trim());
      },
    },
    taxCode: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    contractNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    contractDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    representative: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {},
    },
    bankAccount: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {},
    },
    discountRate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
      validate: {
        min: 0,
        max: 100,
      },
    },
    creditLimit: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    currentDebt: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: "Agents",
    indexes: [
      { fields: ["name"] },
      { fields: ["contractNumber"] },
      { fields: ["isActive"] },
      { fields: ["code"], unique: true },
    ],
  }
);

module.exports = Agent;
