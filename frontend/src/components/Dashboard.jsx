import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/api.js";
import { extractTags, suggestCategory } from "../utils/aiMatch.js";

export default function Dashboard({ mostUsedId, refreshKey, onNavigate }) {
  const { user, logout } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/items");
        setItems(Array.isArray(data) ? data : []);
        setError("");
      } catch {
        setError("Could not load stats. Is the backend running on port 5000?");
      }
    })();
  }, [refreshKey]);

  const total = items.length;
  const withPhoto = items.filter((i) => i.photoUrl || i.photo || i.imageUrl || i.image).length;
  const categories = {};
  items.forEach((i) => { const c = suggestCategory(i); categories[c] = (categories[c] || 0) + 1; });
  const topEntry = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  const topCat = topEntry ? topEntry[0] : "-";
  const catCount = Object.keys(categories).length;

  return (
    <div>
      <div className="card">
        <h2>Dashboard</h2>
        <p>Logged in as {user?.username || user?.name || "User"} ({user?.role || "user"})</p>
        {mostUsedId && <p>Most used: {mostUsedId}</p>}
        {user && logout && <button onClick={logout}>Logout</button>}
        {onNavigate && <button onClick={() => onNavigate("items")} style={{ marginLeft: 8 }}>Browse items</button>}
      </div>
      {error ? <p className="error">{error}</p> : null}
      <div className="stat-grid" style={{ marginTop: 16 }}>
        <div className="stat-card"><div className="stat-value">{total}</div><div className="stat-label">Total items</div></div>
        <div className="stat-card"><div className="stat-value">{withPhoto}</div><div className="stat-label">With photo</div></div>
        <div className="stat-card"><div className="stat-value">{topCat}</div><div className="stat-label">Top category</div></div>
        <div className="stat-card"><div className="stat-value">{catCount}</div><div className="stat-label">Categories</div></div>
      </div>
      <div className="card">
        <h3>Recent items</h3>
        {items.length === 0 ? <p>No items yet.</p> : items.slice(0, 5).map((item) => (
          <div key={item._id || item.id} style={{ marginBottom: 10 }}>
            <strong>{item.title}</strong>{" "}
            <span className="pill pill-neutral">{suggestCategory(item)}</span>
            {item.locationFound ? <span> @ {item.locationFound}</span> : null}
            <div>{extractTags(item).slice(0, 5).map((t) => <span key={t} className="tag-chip">{t}</span>)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

