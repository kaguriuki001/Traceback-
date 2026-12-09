import { useEffect, useMemo, useState } from "react";
import api from "../api/api.js";
import { extractTags, suggestCategory, matchesSearch, findMatches, matchLabel } from "../utils/aiMatch.js";

export default function ItemList({ refreshKey }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/items");
        setItems(Array.isArray(data) ? data : []);
        setError("");
      } catch {
        setError("Could not load items. Is the backend running on port 5000?");
      }
    })();
  }, [refreshKey]);

  const matchesFor = (item) =>
    findMatches(item, items.filter((o) => String(o._id || o.id) !== String(item._id || item.id)));

  const filtered = useMemo(() => {
    let list = items.filter((item) => matchesSearch(item, query));
    if (filter === "likely") list = list.filter((item) => matchesFor(item).length > 0);
    return list;
  }, [items, query, filter]);

  if (error) return <p className="error">{error}</p>;
  const photoSrc = (item) => item.photoUrl || item.photo || item.imageUrl || item.image || "";
  const matchClass = (s) => (s >= 85 ? "match-strong" : s >= 70 ? "match-likely" : "match-possible");
  return (
    <div className="card">
      <h3>Items ({filtered.length})</h3>
      <div className="search-bar">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search phone, wallet, black bag..." />
      </div>
      <div className="filter-chips">
        <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All</button>
        <button type="button" className={filter === "likely" ? "active" : ""} onClick={() => setFilter("likely")}>Likely matches</button>
      </div>
      {filtered.length === 0 ? (
        <div className="empty-state">No items yet. Try a different search.</div>
      ) : (
        <div className="item-list">
          {filtered.map((item) => {
            const tags = extractTags(item).slice(0, 6);
            const best = matchesFor(item)[0];
            const src = photoSrc(item);
            return (
              <article key={item._id || item.id} className="item-card" onClick={() => setSelected(item)} style={{ cursor: "pointer" }}>
                {src ? <img src={src} alt={item.title || "Item"} /> : null}
                <div style={{ padding: "12px" }}>
                  <span className="pill pill-found">Found</span>{" "}
                  <span className="pill pill-neutral">{suggestCategory(item)}</span>
                  {best ? <div style={{ marginTop: 8 }}><span className={`match-badge ${matchClass(best.score)}`}>{matchLabel(best.score)} {best.score}%</span></div> : null}
                  <div style={{ marginTop: 8 }}><strong>{item.title}</strong></div>
                  {item.description ? <p>{item.description}</p> : null}
                  {item.locationFound ? <p>@ {item.locationFound}</p> : null}
                  <div>{tags.map((t) => <span key={t} className="tag-chip">{t}</span>)}</div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {selected ? (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setSelected(null)}>Close</button>
            {photoSrc(selected) ? <img src={photoSrc(selected)} alt={selected.title || "Item"} style={{ width: "100%", borderRadius: 12 }} /> : null}
            <h3>{selected.title}</h3>
            {selected.description ? <p>{selected.description}</p> : null}
            {selected.locationFound ? <p>@ {selected.locationFound}</p> : null}
            <div>{extractTags(selected).map((t) => <span key={t} className="tag-chip">{t}</span>)}</div>
            <h4>Possible matches</h4>
            {matchesFor(selected).length === 0 ? <p>No likely matches yet.</p> : matchesFor(selected).map((m) => (
              <p key={m.item._id || m.item.id}><span className={`match-badge ${matchClass(m.score)}`}>{m.score}%</span> {m.item.title}</p>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
