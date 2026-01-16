import api from "./api";

export const inventoryService = {
  // Lấy danh sách thẻ kho tổng hợp
  getCardSummary: async (params = {}) => {
    const response = await api.get("/inventory/cards/summary", { params });
    return response.data;
  },

  // Lấy lịch sử giao dịch của một sản phẩm trong kho
  getTransactionHistory: async (productId, warehouseId, params = {}) => {
    const response = await api.get(
      `/inventory/cards/product/${productId}/warehouse/${warehouseId}/history`,
      { params }
    );
    // Backend trả về { success: true, data: {...} }
    if (response.data.success && response.data.data) {
      return response.data;
    }
    return response.data;
  },

  // Lấy thông tin thẻ kho theo sản phẩm và kho
  getCardByProduct: async (productId, warehouseId) => {
    const response = await api.get(
      `/inventory/cards/product/${productId}/warehouse/${warehouseId}`
    );
    return response.data;
  },
};
