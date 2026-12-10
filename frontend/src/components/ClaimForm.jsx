import { useState } from "react";
import api, { errMsg } from "../api/api.js";
import ItemMap from "./ItemMap.jsx";

export default function ClaimForm({ item, onClose, notify, onSubmitted }) {
  const [form, setForm] = useState({ claimantName: "", claimantEmail: "", claimantPhone: "", message: "", consent: false });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/items/${item._id}/claims`, form);
      setDone(true);
      onSubmitted?.();
    } catch (err) {
      notify(errMsg(err, "Could not submit claim"), "err");
    } finally {
      setBusy(false);
    }
  };

  const confirmCollection = async () => {
    setBusy(true);
    try {
      await api.patch(`/items/${item._id}/collect`);
      notify("Item collected!", "ok");
      onClose();
    } catch (err) {
      notify(errMsg(err, "Could not confirm collection"), "err");
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500, padding: 32 }}>
        
        {done ? (
          <div style={{ textAlign: "center" }}>
            <h2 style={{ color: "var(--green)" }}>Claim Submitted</h2>
            <p className="muted" style={{ marginBottom: 24 }}>Show this reference at the Lost & Found desk to collect it.</p>
            <div className="ticket" style={{ margin: "0 auto 24px" }}>
              <div className="ticket-label">Your Reference</div>
              <div className="ticket-ref">{item.ref}</div>
            </div>

            {!showMap ? (
              <button className="btn primary full" onClick={() => setShowMap(true)} style={{ marginBottom: 12 }}>
                🗺️ Show me the way to collect it
              </button>
            ) : (
              <div style={{ marginBottom: 24 }}>
                <ItemMap item={item} />
              </div>
            )}

            <button className="btn ghost full" onClick={confirmCollection} disabled={busy}>
              {busy ? "Processing..." : "I have collected this item"}
            </button>
          </div>
        ) : (
          <>
            <h2 style={{ marginTop: 0 }}>Claim this item</h2>
            <p className="muted" style={{ marginBottom: 24 }}><b>{item.title}</b> · {item.ref}</p>

            <form onSubmit={submit} style={{ display: "grid", gap: 16 }}>
              <div>
                <label>Full Name *</label>
                <input value={form.claimantName} onChange={set("claimantName")} placeholder="e.g. Jane Mwangi" required />
              </div>
              <div>
                <label>Official KSG Email *</label>
                <input type="email" value={form.claimantEmail} onChange={set("claimantEmail")} placeholder="you@ksg.ac.ke" required />
              </div>
              <div>
                <label>Proof of Ownership *</label>
                <textarea rows={3} value={form.message} onChange={set("message")} placeholder="Describe a scratch, sticker, or contents..." required minLength={10} />
              </div>
              
              <label className="consent">
                <input type="checkbox" checked={form.consent} onChange={(e) => setForm((f) => ({ ...f, consent: e.target.checked }))} />
                <span>I agree to be contacted and my IP logged for security.</span>
              </label>

              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <button className="btn primary" style={{ flex: 1 }} disabled={busy}>{busy ? "Sending..." : "Submit Claim"}</button>
                <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}