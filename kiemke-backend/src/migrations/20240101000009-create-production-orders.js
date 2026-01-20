'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ProductionOrders', {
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
        allowNull: true,
        references: {
          model: 'Warehouses',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      workshopId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Workshops',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      receiver: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      receiverPhone: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      orderDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      expectedDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      finishedProducts: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      },
      totalAmount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('DRAFT', 'PENDING', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'DRAFT',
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
      confirmedForFinishedProductInput: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      confirmedById: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      confirmedDate: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      attachments: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: [],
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

    await queryInterface.addIndex('ProductionOrders', ['warehouseId']);
    await queryInterface.addIndex('ProductionOrders', ['status']);
    await queryInterface.addIndex('ProductionOrders', ['orderDate']);
    await queryInterface.addIndex('ProductionOrders', ['workshopId']);
    await queryInterface.addIndex('ProductionOrders', ['workshopId', 'status']);
    await queryInterface.addIndex('ProductionOrders', ['code'], { unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('ProductionOrders');
  },
};










