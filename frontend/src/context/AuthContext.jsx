import { createContext, useContext, useEffect, useState } from "react";
import api, { setAuthToken } from "../api/api.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ksgUser") || "null"); } catch { return null; }
  });

  useEffect(() => {
    if (user?.token) setAuthToken(user.token);
    else setAuthToken(null);
  }, [user]);

  const login = async (username, password) => {
    const { data } = await api.post("/auth/login", { username, password });
    const payload = { token: data.token, role: data.role, username: data.username, id: data.id };
    localStorage.setItem("ksgUser", JSON.stringify(payload));
    setUser(payload);
    return payload;
  };

  const logout = () => {
    localStorage.removeItem("ksgUser");
    setUser(null);
    setAuthToken(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);