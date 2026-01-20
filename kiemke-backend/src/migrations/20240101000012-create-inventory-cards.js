'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('InventoryCards', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Products',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      warehouseId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Warehouses',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      transactionDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      transactionType: {
        type: Sequelize.ENUM('RECEIPT', 'ISSUE', 'ADJUSTMENT', 'TRANSFER'),
        allowNull: false,
      },
      referenceType: {
        type: Sequelize.ENUM('GoodsReceipt', 'GoodsIssue', 'StockTaking', 'Transfer'),
        allowNull: true,
      },
      referenceId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      referenceCode: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      quantityIn: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      quantityOut: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      balance: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      price: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      createdById: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addIndex('InventoryCards', ['productId', 'warehouseId', 'transactionDate']);
    await queryInterface.addIndex('InventoryCards', ['transactionDate']);
    await queryInterface.addIndex('InventoryCards', ['referenceType', 'referenceId']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('InventoryCards');
  },
};










