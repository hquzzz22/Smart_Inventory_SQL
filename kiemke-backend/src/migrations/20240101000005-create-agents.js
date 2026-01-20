'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Agents', {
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
      name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      phone: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      address: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      taxCode: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      contractNumber: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      contractDate: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      representative: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      bankAccount: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      discountRate: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0,
      },
      creditLimit: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      currentDebt: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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

    await queryInterface.addIndex('Agents', ['name']);
    await queryInterface.addIndex('Agents', ['contractNumber']);
    await queryInterface.addIndex('Agents', ['isActive']);
    await queryInterface.addIndex('Agents', ['code'], { unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Agents');
  },
};










