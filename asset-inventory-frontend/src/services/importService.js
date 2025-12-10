import api from "./api";

export const importService = {
  // Download template
  downloadTemplate: async () => {
    const response = await api.get("/import/template", {
      responseType: "blob",
    });
    return response.data;
  },

  // Import assets
  importAssets: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post("/import/assets", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress,
    });
    return response.data;
  },

  // Lấy lịch sử import
  getImportHistory: async (params) => {
    const response = await api.get("/import/history", { params });
    return response.data;
  },

  // Lấy chi tiết 1 lần import
  getImportById: async (id) => {
    const response = await api.get(`/import/history/${id}`);
    return response.data;
  },
};
