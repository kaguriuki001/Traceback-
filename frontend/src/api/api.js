import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  timeout: 30000,
});

export const setAuthToken = (token) => {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
};

try {
  const stored = JSON.parse(localStorage.getItem("ksgUser") || "null");
  if (stored?.token) setAuthToken(stored.token);
} catch {}

export const errMsg = (e) => e?.response?.data?.msg || e?.message || "Request failed";

/* ─── analytics endpoints (all under /analytics) ─── */
export const trackEvent = (type, meta) =>
  api.post("/analytics/event", { type, meta }).catch(() => {});

export const getSuggestions = (q) =>
  api
    .get("/analytics/suggestions", { params: { q } })
    .then(r => r.data?.suggestions || [])
    .catch(() => []);

export default api;