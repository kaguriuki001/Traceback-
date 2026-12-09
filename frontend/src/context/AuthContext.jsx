import { createContext, useContext, useEffect, useState } from "react";
import api, { setAuthToken } from "../api/api.js";
export const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ksgUser") || "null"); } catch { return null; }
  });
  useEffect(() => { setAuthToken(user?.token); }, [user]);
  const save = (data) => {
    const payload = { token: data.token, id: data.id || "", role: data.role, username: data.username, email: data.email || "" };
    localStorage.setItem("ksgUser", JSON.stringify(payload));
    setUser(payload);
    return payload;
  };
  const login = async (identifier, password) => {
    const { data } = await api.post("/auth/login", { username: identifier, email: identifier, password });
    return save(data);
  };
  const register = async (username, email, password) => {
    const { data } = await api.post("/auth/register", { username, email, password });
    return save(data);
  };
  const logout = () => {
    localStorage.removeItem("ksgUser");
    setUser(null);
    setAuthToken(null);
  };
  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

