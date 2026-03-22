/**
 * Axios API client with JWT token injection and interceptors
 */
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT on every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err)
);

// Handle 401 globally → redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  me: () => api.get("/auth/me"),
};

// ─── Logs ─────────────────────────────────────────────────────────────────────
export const logsAPI = {
  getAll: (params) => api.get("/logs", { params }),
  getStats: () => api.get("/logs/stats"),
  getTimeline: (hours = 24) => api.get("/logs/timeline", { params: { hours } }),
  delete: (id) => api.delete(`/logs/${id}`),
};

// ─── Attack ───────────────────────────────────────────────────────────────────
export const attackAPI = {
  analyze: (data) => api.post("/attack/analyze", data),
  simulate: (type) => api.post("/attack/simulate", { type }),
};

export default api;
