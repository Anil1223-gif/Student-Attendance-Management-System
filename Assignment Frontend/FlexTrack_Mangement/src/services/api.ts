import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

console.log("🔍 API Base URL:", API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log("📤 Request:", config.method?.toUpperCase(), config.url);

    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    console.error("❌ Request Error:", error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log("✅ Response:", response.config.url, response.status);
    return response;
  },
  (error) => {
    console.error("❌ API Error:", {
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data,
    });

    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("loggedInUser");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  registerAdmin: async (data: any) => {
    console.log("🔵 API: registerAdmin");
    const response = await api.post("/auth/register-admin", data);
    return response.data;
  },

  registerTeacher: async (data: any) => {
    console.log("🔵 API: registerTeacher");
    const response = await api.post("/auth/register-teacher", data);
    return response.data;
  },

  registerStudent: async (data: any) => {
    console.log("🔵 API: registerStudent");
    const response = await api.post("/auth/register-student", data);
    return response.data;
  },

  login: async (email: string, password: string) => {
    console.log("🔵 API: login", { email });
    const response = await api.post("/auth/login", { email, password });
    return response.data;
  },

  getMe: async () => {
    console.log("🔵 API: getMe");
    const response = await api.get("/auth/me");
    return response.data;
  },

  forgotPassword: async (email: string) => {
    console.log("🔵 API: forgotPassword", { email });
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },

  resetPassword: async (resetToken: string, password: string) => {
    console.log("🔵 API: resetPassword");
    const response = await api.post(`/auth/reset-password/${resetToken}`, {
      password,
    });
    return response.data;
  },
};

export default api;
