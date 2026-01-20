import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

console.log("API Base URL:", API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000, // 10 seconds timeout
});

// Helper function để normalize object (thêm _id từ id cho backward compatibility)
const normalizeObject = (obj) => {
  if (!obj || typeof obj !== "object") return obj;
  
  // Nếu là array, normalize từng phần tử
  if (Array.isArray(obj)) {
    return obj.map(normalizeObject);
  }
  
  // Tạo object mới với _id từ id
  const normalized = { ...obj };
  
  // Nếu có id nhưng không có _id, thêm _id
  if (normalized.id !== undefined && normalized._id === undefined) {
    normalized._id = normalized.id;
  }
  
  // Normalize các nested objects
  for (const key in normalized) {
    if (normalized[key] && typeof normalized[key] === "object") {
      if (Array.isArray(normalized[key])) {
        normalized[key] = normalized[key].map(normalizeObject);
      } else {
        normalized[key] = normalizeObject(normalized[key]);
      }
    }
  }
  
  return normalized;
};

// Request interceptor để thêm token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log("API Request:", {
      method: config.method,
      url: config.url,
      baseURL: config.baseURL,
      fullURL: `${config.baseURL}${config.url}`,
    });
    return config;
  },
  (error) => {
    console.error("API Request Error:", error);
    return Promise.reject(error);
  }
);

// Response interceptor để xử lý lỗi và normalize ID
api.interceptors.response.use(
  (response) => {
    // Normalize response data để thêm _id từ id (backward compatibility)
    if (response.data) {
      if (response.data.data) {
        // Nếu có nested data object
        if (Array.isArray(response.data.data)) {
          response.data.data = normalizeObject(response.data.data);
        } else if (typeof response.data.data === "object") {
          // Nếu data là object, normalize nó và các properties bên trong
          const normalizedData = normalizeObject(response.data.data);
          
          // Normalize các arrays trong data (products, warehouses, etc.)
          for (const key in normalizedData) {
            if (Array.isArray(normalizedData[key])) {
              normalizedData[key] = normalizeObject(normalizedData[key]);
            }
          }
          
          response.data.data = normalizedData;
        }
      } else {
        // Nếu data ở root level
        response.data = normalizeObject(response.data);
      }
    }
    
    console.log("API Response:", {
      status: response.status,
      url: response.config.url,
      data: response.data,
    });
    return response;
  },
  (error) => {
    console.error("API Response Error:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      url: error.config?.url,
    });
    
    if (error.response?.status === 401) {
      // Token hết hạn hoặc không hợp lệ
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
