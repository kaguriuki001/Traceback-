import { useEffect, useState } from "react";
import api from "../api/api.js";

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [s, u, f, i] = await Promise.all([
        api.get("/admin/stats"), api.get("/admin/users"), api.get("/admin/feedback"), api.get("/items"),
      ]);
      setStats(s.data); setUsers(u.data || []); setFeedback(f.data || []); setItems(i.data || []); setError("");
    } catch (err) { setError(err?.response?.data?.msg || "Could not load admin data"); }
  };
  useEffect(() => { load(); }, []);

  const run = async (fn) => {
    try { await fn(); load(); }
    catch (err) { alert(err?.response?.data?.msg || "Action failed"); }
  };
  const delUser = (id) => { if (window.confirm("Delete this user?")) run(() => api.delete("/admin/users/" + id)); };
  const setRole = (id, role) => run(() => api.patch("/admin/users/" + id + "/role", { role }));
  const delFeedback = (id) => { if (window.confirm("Delete this feedback?")) run(() => api.delete("/admin/feedback/" + id)); };
  const delItem = (id) => { if (window.confirm("Delete this item?")) run(() => api.delete("/items/" + id)); };
  const reopen = (id) => run(() => api.patch("/items/" + id + "/reopen"));

  return (
    <div>
      {error && <p className="error">{error}</p>}
      {stats && (
        <div className="stat-grid">
          <div className="stat-card"><div className="stat-value">{stats.users}</div><div className="stat-label">Users</div></div>
          <div className="stat-card"><div className="stat-value">{stats.items}</div><div className="stat-label">Items</div></div>
          <div className="stat-card"><div className="stat-value">{stats.open}</div><div className="stat-label">Open</div></div>
          <div className="stat-card"><div className="stat-value">{stats.claimed}</div><div className="stat-label">Claimed</div></div>
          <div className="stat-card"><div className="stat-value">{stats.withPhoto}</div><div className="stat-label">With photo</div></div>
          <div className="stat-card"><div className="stat-value">{stats.feedback}</div><div className="stat-label">Feedback</div></div>
        </div>
      )}
      <div className="card">
        <h3>Users</h3>
        {users.map((u) => (
          <div key={u._id} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
            <strong>{u.username}</strong><span className="muted">{u.email}</span><span className="pill pill-neutral">{u.role}</span>
            <button onClick={() => setRole(u._id, u.role === "admin" ? "user" : "admin")}>{u.role === "admin" ? "Make user" : "Make admin"}</button>
            <button onClick={() => delUser(u._id)}>Delete user</button>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>All items</h3>
        {items.map((i) => (
          <div key={i._id || i.id} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
            <strong>{i.title}</strong><span className="pill pill-neutral">{i.status || "open"}</span><span className="muted">{i.reportedByEmail || ""}</span>
            {i.status === "claimed" && <button onClick={() => reopen(i._id || i.id)}>Reopen</button>}
            <button onClick={() => delItem(i._id || i.id)}>Delete</button>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>Feedback</h3>
        {feedback.length === 0 ? <p className="muted">No feedback yet.</p> : feedback.map((f) => (
          <div key={f._id || f.id} style={{ marginBottom: 8 }}>
            <strong>{f.name || f.username || "User"}</strong> <span className="muted">{f.email || ""}</span>
            <div>{f.message || f.text || f.comment || ""}</div>
            <button onClick={() => delFeedback(f._id || f.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
