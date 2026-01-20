'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('GoodsIssues', {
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
      issueDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      issueType: {
        type: Sequelize.ENUM('PRODUCTION', 'SALE'),
        allowNull: false,
      },
      agentId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Agents',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      productionOrderId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'ProductionOrders',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      salesOrder: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      salesOrderDate: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      receiver: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      receiverAddress: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      receiverPhone: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      contractNumber: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      items: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      },
      totalAmount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      discount: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0,
      },
      discountAmount: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      finalAmount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      paymentStatus: {
        type: Sequelize.ENUM('UNPAID', 'PARTIAL', 'PAID'),
        allowNull: false,
        defaultValue: 'UNPAID',
      },
      paidAmount: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      paymentDate: {
        type: Sequelize.DATE,
        allowNull: true,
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
      keeperId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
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

    await queryInterface.addIndex('GoodsIssues', ['warehouseId']);
    await queryInterface.addIndex('GoodsIssues', ['agentId']);
    await queryInterface.addIndex('GoodsIssues', ['status']);
    await queryInterface.addIndex('GoodsIssues', ['paymentStatus']);
    await queryInterface.addIndex('GoodsIssues', ['issueDate']);
    await queryInterface.addIndex('GoodsIssues', ['code'], { unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('GoodsIssues');
  },
};










