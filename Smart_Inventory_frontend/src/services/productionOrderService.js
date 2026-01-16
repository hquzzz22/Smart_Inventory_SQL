import api from "./api";

export const productionOrderService = {
  getAll: async (params = {}) => {
    const response = await api.get("/production-orders", { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await api.get(`/production-orders/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await api.post("/production-orders", data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await api.put(`/production-orders/${id}`, data);
    return response.data;
  },
  delete: async (id) => {
    const response = await api.delete(`/production-orders/${id}`);
    return response.data;
  },
  approve: async (id) => {
    const response = await api.post(`/production-orders/${id}/approve`);
    return response.data;
  },
};
