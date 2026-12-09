import axios from "axios";

const host = window.location.hostname || "localhost";

export const API_ORIGIN = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "")
  : "http://" + host + ":5000";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://" + host + ":5000/api",
});

export const KSG_EMAIL_DOMAIN = "ksg.ac.ke";

export function isKsgEmail(email) {
  const e = String(email || "").toLowerCase().trim();
  return e.endsWith("@ksg.ac.ke") || e.endsWith(".ksg.ac.ke");
}

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common["Authorization"] = "Bearer " + token;
  } else {
    delete api.defaults.headers.common["Authorization"];
  }
};

api.interceptors.request.use((config) => {
  try {
    const stored = JSON.parse(localStorage.getItem("ksgUser") || "null");
    if (stored && stored.token) {
      config.headers.Authorization = "Bearer " + stored.token;
    }
  } catch (e) {}
  return config;
});

export function photoUrl(photo) {
  if (!photo) return "";
  if (photo.startsWith("http")) return photo;
  if (photo.startsWith("/")) return API_ORIGIN + photo;
  return API_ORIGIN + "/" + photo;
}

export default api;
