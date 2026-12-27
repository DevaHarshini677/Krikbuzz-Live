import axios from "axios";

export const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export const WS_URL = API_URL.replace(/^http/, "ws");

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("krikbuzz_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export function getError(error) {
  const detail = error.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return error.message || "Something went wrong.";
}

export const authAPI = {
  signup: (data) => api.post("/api/auth/signup", data),
  login: (data) => api.post("/api/auth/login", data),
  me: () => api.get("/api/auth/me"),
};

export const matchAPI = {
  matches: () => api.get("/api/matches"),

  balls: (id, since = 0) =>
    api.get(`/api/matches/${id}/balls`, {
      params: { since },
    }),

  predict: (id, data) =>
    api.post(`/api/matches/${id}/predictions`, data),

  leaderboard: (id) =>
    api.get(`/api/matches/${id}/leaderboard`),

  predictions: (id) =>
    api.get(`/api/matches/${id}/predictions/me`),

  chat: (id) =>
    api.get(`/api/matches/${id}/chat`),

  sendChat: (id, text) =>
    api.post(`/api/matches/${id}/chat`, { text }),

  ask: (id, question) =>
    api.post(`/api/matches/${id}/ask`, { question }),

  simulate: (id) =>
    api.post(`/api/matches/${id}/simulate`),
};

export default api;
