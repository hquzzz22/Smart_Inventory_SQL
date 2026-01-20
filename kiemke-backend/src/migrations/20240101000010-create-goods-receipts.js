'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('GoodsReceipts', {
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
      receiptDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      sourceType: {
        type: Sequelize.ENUM('SUPPLIER', 'WORKSHOP'),
        allowNull: false,
      },
      supplierId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Suppliers',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      workshopId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Workshops',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      factoryInspection: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      factoryInspector: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      factoryInspectionDate: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      purchaseOrderId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'PurchaseOrders',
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
      deliveryPerson: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      deliveryUnit: {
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
      status: {
        type: Sequelize.ENUM('DRAFT', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'),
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

    await queryInterface.addIndex('GoodsReceipts', ['warehouseId']);
    await queryInterface.addIndex('GoodsReceipts', ['supplierId']);
    await queryInterface.addIndex('GoodsReceipts', ['purchaseOrderId']);
    await queryInterface.addIndex('GoodsReceipts', ['productionOrderId']);
    await queryInterface.addIndex('GoodsReceipts', ['status']);
    await queryInterface.addIndex('GoodsReceipts', ['receiptDate']);
    await queryInterface.addIndex('GoodsReceipts', ['code'], { unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('GoodsReceipts');
  },
};










