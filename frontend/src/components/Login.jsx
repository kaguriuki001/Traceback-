import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { isKsgEmail } from "../api/api.js";

export default function Login({ onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (mode === "register") {
        if (!isKsgEmail(form.email)) { setError("Only @ksg.ac.ke email addresses are allowed"); return; }
        await register(form.username.trim(), form.email.trim().toLowerCase(), form.password);
      } else {
        await login(form.username.trim(), form.password);
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err?.response?.data?.msg || "Invalid credentials");
    } finally { setBusy(false); }
  };
  return (
    <div className="card">
      <h2>KSG Lost &amp; Found - Staff Login</h2>
      <p className="muted">Guests can browse items. Only @ksg.ac.ke accounts can post or claim.</p>
      {error && <p className="error">{error}</p>}
      <div className="filter-chips" style={{ marginBottom: 12 }}>
        <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Log In</button>
        <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Register</button>
      </div>
      <form onSubmit={onSubmit}>
        {mode === "register" && <input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />}
        {mode === "login" && <input placeholder="Username or KSG email" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />}
        {mode === "register" && <input type="email" placeholder="you@ksg.ac.ke" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />}
        <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button type="submit" disabled={busy}>{busy ? "Please wait..." : (mode === "register" ? "Register" : "Log In")}</button>
      </form>
      <p className="muted">Seeded admin: admin@ksg.ac.ke / AdminPass123</p>
    </div>
  );
}
