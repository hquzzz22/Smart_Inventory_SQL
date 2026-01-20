'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('StockTakings', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      code: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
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
      stockTakingDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      items: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      },
      totalDifference: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      totalDifferenceValue: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      status: {
        type: Sequelize.ENUM('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'APPROVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      solution: {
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
      approvedById: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      approvedDate: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      team: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: [],
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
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

    await queryInterface.addIndex('StockTakings', ['warehouseId']);
    await queryInterface.addIndex('StockTakings', ['status']);
    await queryInterface.addIndex('StockTakings', ['stockTakingDate']);
    await queryInterface.addIndex('StockTakings', ['code'], { unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('StockTakings');
  },
};










