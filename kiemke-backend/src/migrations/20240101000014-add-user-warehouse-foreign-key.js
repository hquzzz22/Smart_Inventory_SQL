'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Thêm foreign key warehouseId vào Users sau khi Warehouses đã được tạo
    await queryInterface.addConstraint('Users', {
      fields: ['warehouseId'],
      type: 'foreign key',
      name: 'Users_warehouseId_fkey',
      references: {
        table: 'Warehouses',
        field: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeConstraint('Users', 'Users_warehouseId_fkey');
  },
};










