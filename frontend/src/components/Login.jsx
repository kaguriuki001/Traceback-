import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const onSubmit = async (e) => {
    e.preventDefault(); setError("");
    try { await login(form.username, form.password); } catch { setError("Invalid credentials"); }
  };
  return (
    <div className="card">
      <h2>KSG Lost & Found - Staff Login</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={onSubmit}>
        <input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
        <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button type="submit">Log In</button>
      </form>
      <p>admin / AdminPass123</p>
    </div>
  );
}
