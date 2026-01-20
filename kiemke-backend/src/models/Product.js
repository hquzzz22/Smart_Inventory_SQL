const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { UNITS } = require("../config/constant");

const Product = sequelize.define(
  "Product",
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
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Categories",
        key: "id",
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    unit: {
      type: DataTypes.ENUM(...UNITS),
      allowNull: false,
      defaultValue: "CAI",
    },
    price: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    minStock: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    maxStock: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    currentStock: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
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
    barcode: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      sparse: true, // MySQL không hỗ trợ sparse index, sẽ xử lý bằng cách khác
    },
    qrCode: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    specifications: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    model: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    manufacturer: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    origin: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: "Products",
    indexes: [
      { fields: ["categoryId"] },
      { fields: ["warehouseId"] },
      { fields: ["currentStock"] },
      { fields: ["code"], unique: true },
      { fields: ["name"] },
    ],
    hooks: {
      beforeSave: async (product) => {
        if (product.minStock > product.maxStock) {
          throw new Error("Mức tồn kho tối thiểu không được lớn hơn mức tối đa");
        }
      },
    },
  }
);

// Virtual để kiểm tra trạng thái tồn kho (sẽ được xử lý ở application level)
Product.prototype.getStockStatus = function () {
  if (this.currentStock <= this.minStock) {
    return "LOW";
  } else if (this.currentStock >= this.maxStock) {
    return "HIGH";
  }
  return "NORMAL";
};

module.exports = Product;
