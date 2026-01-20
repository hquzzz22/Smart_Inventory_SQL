const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");
const { TRANSACTION_TYPES } = require("../config/constant");
const { Op } = require("sequelize");

const InventoryCard = sequelize.define(
  "InventoryCard",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Products",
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
    transactionDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    transactionType: {
      type: DataTypes.ENUM(...Object.values(TRANSACTION_TYPES)),
      allowNull: false,
    },
    referenceType: {
      type: DataTypes.ENUM("GoodsReceipt", "GoodsIssue", "StockTaking", "Transfer"),
      allowNull: true,
    },
    referenceId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    referenceCode: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    quantityIn: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    quantityOut: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    balance: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    price: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    note: {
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
  },
  {
    tableName: "InventoryCards",
    indexes: [
      { fields: ["productId", "warehouseId", "transactionDate"] },
      { fields: ["transactionDate"] },
      { fields: ["referenceType", "referenceId"] },
    ],
  }
);

// Static method để lấy số dư tồn kho hiện tại
InventoryCard.getCurrentBalance = async function (productId, warehouseId) {
  const lastTransaction = await this.findOne({
    where: {
      productId,
      warehouseId,
    },
    order: [["transactionDate", "DESC"], ["createdAt", "DESC"]],
  });

  return lastTransaction ? parseFloat(lastTransaction.balance) : 0;
};

// Static method để lấy lịch sử giao dịch theo kỳ
InventoryCard.getTransactionHistory = async function (
  productId,
  warehouseId,
  startDate,
  endDate
) {
  const where = {
    productId,
    warehouseId,
  };

  if (startDate || endDate) {
    where.transactionDate = {};
    if (startDate) where.transactionDate[Op.gte] = new Date(startDate);
    if (endDate) where.transactionDate[Op.lte] = new Date(endDate);
  }

  const Product = require("./Product");
  const Warehouse = require("./Warehouse");
  const User = require("./User");

  return await this.findAll({
    where,
    order: [["transactionDate", "ASC"], ["createdAt", "ASC"]],
    include: [
      {
        model: Product,
        as: "product",
        attributes: ["code", "name", "unit"],
      },
      {
        model: Warehouse,
        as: "warehouse",
        attributes: ["code", "name"],
      },
      {
        model: User,
        as: "createdBy",
        attributes: ["fullName"],
      },
    ],
  });
};

module.exports = InventoryCard;
