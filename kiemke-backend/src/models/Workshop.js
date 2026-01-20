const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Workshop = sequelize.define(
  "Workshop",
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
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        is: /^[0-9]{10,11}$/,
      },
    },
    manager: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {},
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
    tableName: "Workshops",
    indexes: [
      { fields: ["name"] },
      { fields: ["isActive"] },
      { fields: ["code"], unique: true },
    ],
  }
);

module.exports = Workshop;
