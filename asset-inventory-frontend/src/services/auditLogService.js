import api from "./api";

export const auditLogService = {
  // Lấy danh sách audit logs với filter
  getAuditLogs: async (params) => {
    const response = await api.get("/audit-logs", { params });
    return response.data;
  },

  // Lấy lịch sử của 1 tài sản
  getAssetHistory: async (assetId, params) => {
    const response = await api.get(`/audit-logs/asset/${assetId}`, { params });
    return response.data;
  },

  // Lấy lịch sử của 1 phiếu kiểm kê
  getSheetHistory: async (sheetId, params) => {
    const response = await api.get(`/audit-logs/sheet/${sheetId}`, { params });
    return response.data;
  },

  // Lấy thống kê audit logs
  getAuditStats: async (params) => {
    const response = await api.get("/audit-logs/stats", { params });
    return response.data;
  },

  // Xóa logs cũ
  cleanupOldLogs: async (daysOld) => {
    const response = await api.delete("/audit-logs/cleanup", {
      data: { daysOld },
    });
    return response.data;
  },
};
