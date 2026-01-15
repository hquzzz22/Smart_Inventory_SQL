import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Kiểm tra token trong localStorage khi component mount
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error("Error parsing user data:", error);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    try {
      console.log("Attempting login with:", { username });
      const response = await api.post("/auth/login", { username, password });
      console.log("Login response:", response.data);
      
      // Backend trả về { success: true, message: "...", data: { user, token } }
      const responseData = response.data;
      
      // Kiểm tra xem data có tồn tại không
      if (!responseData.data) {
        console.error("Missing data in response:", responseData);
        return {
          success: false,
          message: responseData.message || "Phản hồi từ server không hợp lệ",
        };
      }

      const { token, user } = responseData.data;

      if (!token || !user) {
        console.error("Missing token or user in response data:", responseData.data);
        return {
          success: false,
          message: "Phản hồi từ server không hợp lệ - thiếu token hoặc user",
        };
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      setUser(user);

      console.log("Login successful, user set:", user);
      return { success: true };
    } catch (error) {
      console.error("Login API error:", error);
      console.error("Error response:", error.response?.data);
      
      // Xử lý các loại lỗi khác nhau
      if (error.code === "ECONNREFUSED" || error.message === "Network Error") {
        return {
          success: false,
          message: "Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.",
        };
      }
      
      if (error.response?.status === 401) {
        return {
          success: false,
          message: error.response?.data?.message || "Tên đăng nhập hoặc mật khẩu không đúng",
        };
      }
      
      return {
        success: false,
        message: error.response?.data?.message || error.message || "Đăng nhập thất bại",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  };

  const value = {
    user,
    login,
    logout,
    updateUser,
    loading,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

