import axios from "axios";
import { authStorage } from "./authStorage";
import { Platform } from "react-native";

// Use your computer's LAN IP for physical device support (Expo Go)
const API_BASE_URL = "http://10.113.235.138:8000";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to all requests
apiClient.interceptors.request.use(async (config) => {
  const token = await authStorage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: async (email: string, password: string) => {
    const res = await apiClient.post("/auth/register", { email, password });
    if (res.data.access_token) {
      await authStorage.saveToken(res.data.access_token);
      await authStorage.saveUser({ id: res.data.id, email: res.data.email });
    }
    return res;
  },
  
  login: async (email: string, password: string) => {
    const res = await apiClient.post("/auth/login", { email, password });
    if (res.data.access_token) {
      await authStorage.saveToken(res.data.access_token);
      await authStorage.saveUser(res.data.user);
    }
    return res;
  },

  logout: async () => {
    await authStorage.clearAuth();
  },

  getMe: () => apiClient.get("/auth/me"),
};

// Rest of your API exports stay the same
export const transactionsAPI = {
  baseURL: API_BASE_URL, // Expose for direct fetch calls (e.g., FormData)
  uploadCSV: (formData: FormData) =>
    apiClient.post("/transactions/upload-csv", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  getTransactions: () => apiClient.get("/transactions"),

  getAll: async () => {
    const token = await authStorage.getToken();
    return apiClient.get("/transactions", {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
  sync: async (transactions: any[]) => {
    const token = await authStorage.getToken();
    return apiClient.post("/transactions/sync", transactions, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};

export const analyticsAPI = {
  getSummary: (fromDate: string, toDate: string) =>
    apiClient.get(`/analytics/summary?from_date=${fromDate}&to_date=${toDate}`),
  
  detectLeaks: (fromDate: string, toDate: string) =>
    apiClient.post(`/analytics/leaks/detect?from_date=${fromDate}&to_date=${toDate}`),
};

export const aiAPI = {
  generateInsights: (fromDate: string, toDate: string) =>
    apiClient.post(`/ai/insights/generate?from_date=${fromDate}&to_date=${toDate}`),
};

export default apiClient;
