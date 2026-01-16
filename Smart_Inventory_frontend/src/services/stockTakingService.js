import api from "./api";

export const stockTakingService = {
  getAll: async (params = {}) => {
    const response = await api.get("/stock-taking", { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/stock-taking/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/stock-taking", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/stock-taking/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/stock-taking/${id}`);
    return response.data;
  },
};
