import { useState } from "react";
import api, { trackEvent } from "../api/api.js";
import CampusIndoorMap from "./CampusIndoorMap.jsx";

export default function ItemCard({ item, user, notify, onChanged }) {
  const [claiming, setClaiming] = useState(false);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [collecting, setCollecting] = useState(false);

  const submitClaim = async (e) => {
    e.preventDefault();
    if (!/@ksg\.ac\.ke$/i.test(email.trim())) {
      notify?.("Use your @ksg.ac.ke email to claim", "err");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.patch(`/items/${item._id}`, {
        status: "claimed",
        claimedBy: email.trim().toLowerCase(),
        claimNote: note,
      });
      trackEvent("claim_success", { itemId: item._id, verified: data?.verified, flagged: data?.flagged });

      if (data?.verified) {
        notify?.(`✓ Verified claim · IP ${data.claimIp || "recorded"}`);
      } else if (data?.flagged) {
        notify?.(`Claim submitted — awaiting admin review · IP ${data.claimIp || "recorded"}`);
      } else {
        notify?.("Claim submitted — visit Margaret Kobia's Office to collect.");
      }

      setClaiming(false);
      onChanged?.();
    } catch (e2) {
      const msg = e2?.response?.data?.msg || "Claim failed";
      notify?.(msg, "err");
      trackEvent("claim_failed", { itemId: item._id, msg });
    } finally {
      setBusy(false);
    }
  };

  const collect = async () => {
    if (!window.confirm(`Confirm collection of "${item.title}"? It will be permanently removed.`)) return;
    setCollecting(true);
    try {
      const { data } = await api.delete(`/items/${item._id}`);
      trackEvent("item_collected", {
        itemId: item._id,
        title: item.title,
        category: item.category,
      });
      notify?.(`"${item.title}" collected${data?.msg ? " · " + data.msg : ""}`);
      onChanged?.();
    } catch (e) {
      notify?.(e?.response?.data?.msg || "Failed to delete item", "err");
    } finally {
      setCollecting(false);
    }
  };

  /* ── status label ── */
  const statusLabel = () => {
    if (item.status === "collected") return "Collected";
    if (item.status === "claimed") {
      if (item.verified) return "Verified";
      if (item.flagged) return "Review";
      return "Claimed";
    }
    return "Open";
  };
  const statusClass = () => {
    if (item.status === "claimed") {
      if (item.verified) return "verified";
      if (item.flagged) return "flagged";
      return "claimed";
    }
    return "unclaimed";
  };

  return (
    <article className="card">
      <div className="card-media">
        {item.image ? (
          <img
            src={item.image}
            alt={item.title}
            style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }}
            onError={(e) => { e.target.style.display = "none"; }}
          />
        ) : (
          <span>{item.type === "found" ? "📦" : "🔍"}</span>
        )}
        <span className={`card-status ${statusClass()}`}>
          {statusLabel()}
        </span>
      </div>

      <div className="card-body">
        <h3 className="card-title">{item.title}</h3>
        {item.description && <p className="card-desc">{item.description}</p>}

        <div className="card-meta">
          <div>📍 {item.location || "Unknown"}</div>
          <div>🗓 {item.date || new Date(item.createdAt || Date.now()).toLocaleDateString()}</div>
          {item.category && <div>🏷 {item.category}</div>}
          {item.status === "claimed" && item.claimedBy && (
            <div style={{ fontFamily: "monospace", fontSize: 11 }}>
              🔐 {item.claimedBy}
            </div>
          )}
        </div>

        {!claiming && (
          <div className="card-actions">
            <button
              className="btn primary tiny"
              onClick={() => { setClaiming(true); trackEvent("claim_attempt", { itemId: item._id }); }}
              disabled={item.status === "claimed"}
            >
              {item.status === "claimed" ? "Already claimed" : "This is mine"}
            </button>
            {item.status === "claimed" && (
              <>
                <button className="btn ghost tiny" onClick={() => setShowMap((s) => !s)}>
                  {showMap ? "Hide map" : "Show me the way"}
                </button>
                <button className="btn tiny" onClick={collect} disabled={collecting}>
                  {collecting ? "Removing…" : "I have collected this item"}
                </button>
              </>
            )}
          </div>
        )}

        {claiming && (
          <form onSubmit={submitClaim} className="claim-form" style={{ display: "grid", gap: 8 }}>
            <div style={{
              fontSize: 11,
              color: "var(--muted)",
              background: "var(--bg)",
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px dashed var(--line)",
              lineHeight: 1.5,
            }}>
              🔐 Claims are verified against lost reports and logged with your IP address.
            </div>
            <input
              type="email"
              placeholder="you@ksg.ac.ke"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              placeholder="How do you know it's yours?"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn ghost tiny" onClick={() => setClaiming(false)}>
                Cancel
              </button>
              <button type="submit" className="btn primary tiny" disabled={busy}>
                {busy ? "Submitting…" : "Submit claim"}
              </button>
            </div>
          </form>
        )}

        {showMap && (
          <CampusIndoorMap
            itemLocation={item.holder || item.location || "Margaret Kobia's Office"}
            highlightName={item.holder || "Margaret Kobia"}
          />
        )}
      </div>
    </article>
  );
}