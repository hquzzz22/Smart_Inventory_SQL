'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Products', {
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
      categoryId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Categories',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      unit: {
        type: Sequelize.ENUM('KG', 'G', 'L', 'ML', 'M', 'M2', 'M3', 'CAI', 'HOP', 'THUNG', 'BICH', 'GOI', 'CHIEC', 'BO', 'TAM'),
        allowNull: false,
        defaultValue: 'CAI',
      },
      price: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      minStock: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      maxStock: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      currentStock: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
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
      barcode: {
        type: Sequelize.STRING,
        allowNull: true,
        unique: true,
      },
      qrCode: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      specifications: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      model: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      manufacturer: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      origin: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      images: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: [],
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

    await queryInterface.addIndex('Products', ['categoryId']);
    await queryInterface.addIndex('Products', ['warehouseId']);
    await queryInterface.addIndex('Products', ['currentStock']);
    await queryInterface.addIndex('Products', ['code'], { unique: true });
    await queryInterface.addIndex('Products', ['name']);
    // Note: MySQL không hỗ trợ partial unique index, nên barcode unique sẽ áp dụng cho cả NULL
    // Nếu cần, có thể tạo unique constraint riêng ở application level
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Products');
  },
};

