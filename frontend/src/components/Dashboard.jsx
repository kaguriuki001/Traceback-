import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import api, { photoUrl, isKsgEmail } from "../api/api.js";
import { extractTags, suggestCategory } from "../utils/aiMatch.js";

export default function Dashboard({ mostUsedId, refreshKey, onNavigate }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const canPost = Boolean(user && (user.role === "admin" || isKsgEmail(user.email)));
  const isAdmin = user?.role === "admin";

  const load = async () => {
    try {
      const { data } = await api.get("/items");
      setItems(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setError("Could not load stats. Is the backend running on port 5000?");
    }
  };
  useEffect(() => { load(); }, [refreshKey]);

  const claim = async (id) => {
    try { await api.patch("/items/" + id + "/claim"); load(); }
    catch (err) { alert(err?.response?.data?.msg || "Could not claim item"); }
  };
  const reopen = async (id) => {
    try { await api.patch("/items/" + id + "/reopen"); load(); }
    catch (err) { alert(err?.response?.data?.msg || "Could not reopen item"); }
  };

  const openItems = items.filter((i) => (i.status || "open").toLowerCase() !== "claimed");
  const total = openItems.length;
  const withPhotoItems = openItems.filter((i) => photoUrl(i.photo || i.photoUrl || i.imageUrl || i.image));
  const categories = {};
  openItems.forEach((i) => { const c = suggestCategory(i); categories[c] = (categories[c] || 0) + 1; });
  const topEntry = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  const topCat = topEntry ? topEntry[0] : "-";
  const catCount = Object.keys(categories).length;

  const actions = (item) => {
    const id = item._id || item.id;
    const status = (item.status || "open").toLowerCase();
    return (
      <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
        {canPost && status !== "claimed" && <button onClick={() => claim(id)}>Claim</button>}
        {isAdmin && status === "claimed" && <button onClick={() => reopen(id)}>Reopen</button>}
      </div>
    );
  };

  return (
    <div>
      <div className="card">
        <h2>Dashboard</h2>
        <p>Logged in as {user?.username || user?.name || "Guest"} ({user?.role || "guest"})</p>
        {mostUsedId && <p>Most used: {mostUsedId}</p>}
        {onNavigate && <button onClick={() => onNavigate("items")}>Browse items</button>}
      </div>
      {error ? <p className="error">{error}</p> : null}
      <div className="stat-grid" style={{ marginTop: 16 }}>
        <div className="stat-card"><div className="stat-value">{total}</div><div className="stat-label">Open items</div></div>
        <div className="stat-card"><div className="stat-value">{withPhotoItems.length}</div><div className="stat-label">With photo</div></div>
        <div className="stat-card"><div className="stat-value">{topCat}</div><div className="stat-label">Top category</div></div>
        <div className="stat-card"><div className="stat-value">{catCount}</div><div className="stat-label">Categories</div></div>
      </div>
      <div className="card">
        <h3>Latest photos</h3>
        {withPhotoItems.length === 0 ? <p className="muted">No photos yet. Post an item with a picture.</p> : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 14 }}>
            {withPhotoItems.slice(0, 8).map((item) => (
              <div key={item._id || item.id}>
                <img src={photoUrl(item.photo || item.photoUrl || item.imageUrl || item.image)} alt={item.title} style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 10 }} />
                <div style={{ marginTop: 6 }}><strong>{item.title}</strong> <span className="pill pill-neutral">{suggestCategory(item)}</span></div>
                {(item.status || "open") === "claimed" && <span className="pill pill-resolved">Claimed</span>}
                {item.locationFound && <div className="muted">{item.locationFound}</div>}
                {actions(item)}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="card">
        <h3>Recent items</h3>
        {openItems.length === 0 ? <p>No items yet.</p> : openItems.slice(0, 5).map((item) => {
          const src = photoUrl(item.photo || item.photoUrl || item.imageUrl || item.image);
          return (
            <div key={item._id || item.id} style={{ marginBottom: 10, display: "flex", gap: 12, alignItems: "flex-start" }}>
              {src ? <img src={src} alt={item.title} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8 }} /> : <div className="empty-state" style={{ width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center" }}>No photo</div>}
              <div>
                <strong>{item.title}</strong>{" "}
                <span className="pill pill-neutral">{suggestCategory(item)}</span>
                {(item.status || "open") === "claimed" && <span className="pill pill-resolved">Claimed</span>}
                {item.locationFound ? <span> @ {item.locationFound}</span> : null}
                <div>{extractTags(item).slice(0, 5).map((t) => <span key={t} className="tag-chip">{t}</span>)}</div>
                {actions(item)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

