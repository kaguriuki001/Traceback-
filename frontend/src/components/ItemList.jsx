import { useEffect, useState } from "react";
import api, { photoUrl, isKsgEmail } from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { extractTags, suggestCategory } from "../utils/aiMatch.js";

export default function ItemList({ refreshKey }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const canPost = Boolean(user && (user.role === "admin" || isKsgEmail(user.email)));
  const isAdmin = user?.role === "admin";

  const load = async () => {
    try {
      const { data } = await api.get("/items");
      setItems(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setError("Could not load items.");
    }
  };
  useEffect(() => { load(); }, [refreshKey]);

  const claim = async (id) => {
    try { await api.patch("/items/" + id + "/claim"); load(); }
    catch (err) { alert(err?.response?.data?.msg || "Could not claim item"); }
  };
  const reopen = async (id) => { try { await api.patch("/items/" + id + "/reopen"); load(); } catch (err) { alert(err?.response?.data?.msg || "Could not reopen item"); } };
  const edit = async (item) => { const title = window.prompt("Title", item.title || ""); if (title === null) return; const description = window.prompt("Description", item.description || ""); if (description === null) return; const locationFound = window.prompt("Location", item.locationFound || ""); if (locationFound === null) return; try { await api.patch("/items/" + (item._id || item.id), { title, description, locationFound }); load(); } catch (err) { alert(err?.response?.data?.msg || "Could not edit item"); } };
  const remove = async (id) => {
    if (!window.confirm("Delete this item?")) return;
    try { await api.delete("/items/" + id); load(); }
    catch (err) { alert(err?.response?.data?.msg || "Could not delete item"); }
  };

  const q = search.toLowerCase();
  const visible = items.filter((i) => {
    const type = (i.type || "found").toLowerCase();
    const status = (i.status || "open").toLowerCase();
    if (filter === "lost" && type !== "lost") return false;
    if (filter === "found" && type !== "found") return false;
    if (filter === "claimed" && status !== "claimed") return false;
    if (filter !== "claimed" && status === "claimed") return false; // auto-remove claimed from main lists
    if (!q) return true;
    return [i.title, i.description, i.locationFound, suggestCategory(i)].join(" ").toLowerCase().includes(q);
  });

  return (
    <div>
      <div className="search-bar">
        <input placeholder="Search items, location, category..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="filter-chips">
        {["all", "lost", "found", "claimed"].map((f) => (
          <button key={f} type="button" className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {visible.length === 0 ? (
        <div className="empty-state">No items found.</div>
      ) : (
        <div className="item-list">
          {visible.map((item) => {
            const src = photoUrl(item.photo || item.photoUrl || item.imageUrl || item.image);
            const type = (item.type || "found").toLowerCase();
            const status = (item.status || "open").toLowerCase();
            return (
              <div key={item._id || item.id} className="item-card card">
                {src ? <img src={src} alt={item.title} /> : <div className="empty-state" style={{ marginBottom: 10 }}>No photo</div>}
                <h3 style={{ margin: "8px 0 4px" }}>{item.title}</h3>
                <div style={{ marginBottom: 6 }}>
                  <span className={status === "claimed" ? "pill pill-resolved" : (type === "lost" ? "pill pill-lost" : "pill pill-found")}>{status === "claimed" ? "Claimed" : type}</span>{" "}
                  <span className="pill pill-neutral">{suggestCategory(item)}</span>
                </div>
                {item.description && <p>{item.description}</p>}
                {item.locationFound && <p className="muted">Location: {item.locationFound}</p>}
                {item.reportedByEmail && <p className="muted">Reported by: {item.reportedByEmail}</p>}
                <div>{extractTags(item).slice(0, 6).map((t) => <span key={t} className="tag-chip">{t}</span>)}</div>
                <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {canPost && status !== "claimed" && <button onClick={() => claim(item._id || item.id)}>Claim</button>}
                  {isAdmin && status === "claimed" && <button onClick={() => reopen(item._id || item.id)}>Reopen</button>}
                  {isAdmin && <button onClick={() => edit(item)}>Edit</button>}
                  {isAdmin && <button onClick={() => remove(item._id || item.id)}>Delete</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


