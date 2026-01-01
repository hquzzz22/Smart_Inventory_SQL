import api from "./api";

export const inventoryService = {
  createSheet: async (sheetData) => {
    const response = await api.post("/inventory-sheets", sheetData);
    return response.data;
  },

  getSheets: async () => {
    const response = await api.get("/inventory-sheets");
    return response.data;
  },

  getSheetById: async (id) => {
    const response = await api.get(`/inventory-sheets/${id}`);
    return response.data;
  },

  getSheetAssets: async (sheetId, params) => {
    const response = await api.get(`/inventory-sheets/${sheetId}/assets`, {
      params,
    });
    // Backend trả về { data: [...], pagination: {...} }
    // Trả về cả data và pagination để frontend có thể dùng
    if (response.data?.data && response.data?.pagination) {
      return {
        data: response.data.data,
        pagination: response.data.pagination,
      };
    }
    // Backward compatible: nếu response là array trực tiếp
    return {
      data: Array.isArray(response.data) ? response.data : [],
      pagination: {
        page: 1,
        limit: response.data?.length || 0,
        total: Array.isArray(response.data) ? response.data.length : 0,
        totalPages: 1,
      },
    };
  },

  getSheetAssetsGrouped: async (sheetId, params) => {
    const response = await api.get(
      `/inventory-sheets/${sheetId}/assets/grouped`,
      { params }
    );
    return response.data;
  },

  getSheetSummary: async (sheetId) => {
    const response = await api.get(`/inventory-sheets/${sheetId}/summary`);
    return response.data;
  },

  exportSheetAssets: async (sheetId, status) => {
    const response = await api.get(`/inventory-sheets/${sheetId}/export`, {
      params: { status },
      responseType: "blob",
    });
    return response.data;
  },

  lockSheet: async (id) => {
    const response = await api.patch(`/inventory-sheets/${id}/lock`);
    return response.data;
  },

  unlockSheet: async (id) => {
    const response = await api.patch(`/inventory-sheets/${id}/unlock`);
    return response.data;
  },

  deleteSheet: async (id) => {
    const response = await api.delete(`/inventory-sheets/${id}`);
    return response.data;
  },

  searchSheets: async (params) => {
    const response = await api.get("/inventory-sheets/search", { params });
    return response.data;
  },

  updateCheck: async (checkData) => {
    const response = await api.post("/inventory-checks", checkData);
    return response.data;
  },

  updateAssignments: async (sheetId, assignments) => {
    const response = await api.patch(
      `/inventory-sheets/${sheetId}/assignments`,
      { assignments }
    );
    return response.data;
  },

  // Extra scanned (quét thừa)
  getExtraScanned: async (sheetId, params) => {
    const response = await api.get(`/inventory-sheets/${sheetId}/extra-scanned`, {
      params,
    });
    if (response.data?.data && response.data?.pagination) {
      return {
        data: response.data.data,
        pagination: response.data.pagination,
      };
    }
    return {
      data: Array.isArray(response.data) ? response.data : [],
      pagination: {
        page: 1,
        limit: response.data?.length || 0,
        total: Array.isArray(response.data) ? response.data.length : 0,
        totalPages: 1,
        hasMore: false,
      },
    };
  },

  deleteExtraScanned: async (sheetId, assetId) => {
    const response = await api.delete(
      `/inventory-sheets/${sheetId}/extra-scanned/${assetId}`
    );
    return response.data;
  },

  deleteAllExtraScanned: async (sheetId) => {
    const response = await api.delete(`/inventory-sheets/${sheetId}/extra-scanned`);
    return response.data;
  },

  // Đối chiếu tài sản thiếu với tài sản quét thừa
  getMissingAssets: async (sheetId, params) => {
    const response = await api.get(
      `/inventory-sheets/${sheetId}/missing-assets`,
      { params }
    );
    return response.data;
  },

  getMissingMatches: async (sheetId, params) => {
    const response = await api.get(
      `/inventory-sheets/${sheetId}/missing-matches`,
      { params }
    );
    return response.data;
  },

  confirmMatch: async (sheetId, data) => {
    const response = await api.post(
      `/inventory-sheets/${sheetId}/confirm-match`,
      data
    );
    return response.data;
  },

  // ✅ MỚI: Xác nhận tất cả tài sản thiếu có đối chiếu
  confirmMatchAll: async (sheetId, search) => {
    const response = await api.post(
      `/inventory-sheets/${sheetId}/confirm-match-all`,
      { search }
    );
    return response.data;
  },
};
