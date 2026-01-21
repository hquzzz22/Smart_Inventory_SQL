/**
 * Utility function để filter danh sách kho dựa trên quyền của người dùng
 * 
 * @param {Array} warehouses - Danh sách tất cả kho
 * @param {Object} user - Thông tin người dùng hiện tại
 * @returns {Array} - Danh sách kho được phép truy cập
 */
export const getFilteredWarehouses = (warehouses, user) => {
  if (!user || !warehouses || warehouses.length === 0) {
    return warehouses || [];
  }

  // ADMIN và DIRECTOR có quyền xem tất cả kho
  if (user.role === "ADMIN" || user.role === "DIRECTOR") {
    return warehouses;
  }

  // MANAGER và WAREHOUSE_KEEPER chỉ thấy kho được gán cho họ
  if (user.role === "MANAGER" || user.role === "WAREHOUSE_KEEPER") {
    if (!user.warehouse) {
      // Nếu user không được gán kho nào, trả về mảng rỗng
      return [];
    }

    // Lấy warehouse ID (có thể là object hoặc string)
    const userWarehouseId = 
      typeof user.warehouse === "string" 
        ? user.warehouse 
        : user.warehouse._id || user.warehouse.id || user.warehouse;

    // Filter chỉ kho được gán
    return warehouses.filter((warehouse) => {
      const warehouseId = warehouse._id || warehouse.id || warehouse;
      return String(warehouseId) === String(userWarehouseId);
    });
  }

  // Các role khác (ACCOUNTANT, SALES, SUPPLY) có thể thấy tất cả kho
  // hoặc có thể customize theo yêu cầu
  return warehouses;
};

/**
 * Kiểm tra xem user có quyền truy cập kho cụ thể không
 * 
 * @param {string} warehouseId - ID của kho cần kiểm tra
 * @param {Object} user - Thông tin người dùng hiện tại
 * @returns {boolean} - true nếu có quyền, false nếu không
 */
export const canAccessWarehouse = (warehouseId, user) => {
  if (!user || !warehouseId) {
    return false;
  }

  // ADMIN và DIRECTOR có quyền truy cập tất cả kho
  if (user.role === "ADMIN" || user.role === "DIRECTOR") {
    return true;
  }

  // MANAGER và WAREHOUSE_KEEPER chỉ có quyền truy cập kho được gán
  if (user.role === "MANAGER" || user.role === "WAREHOUSE_KEEPER") {
    if (!user.warehouse) {
      return false;
    }

    const userWarehouseId = 
      typeof user.warehouse === "string" 
        ? user.warehouse 
        : user.warehouse._id || user.warehouse.id || user.warehouse;

    return String(warehouseId) === String(userWarehouseId);
  }

  // Các role khác có quyền truy cập tất cả kho
  return true;
};



























