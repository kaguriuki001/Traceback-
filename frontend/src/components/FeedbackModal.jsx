import { useState } from "react";
import api, { errMsg } from "../api/api.js";

export default function FeedbackModal({ onClose, notify }) {
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/feedback", { comment, rating });
      notify("Thank you for your feedback.", "ok");
      onClose?.();
    } catch (err) { notify(errMsg(err, "Could not send feedback"), "err"); }
    finally { setBusy(false); }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 style={{ marginTop: 0, textAlign: "center" }}>How is the Lost &amp; Found working?</h2>
        <p className="muted" style={{ textAlign: "center", marginBottom: 24 }}>Optional. Only admins see your note.</p>
        
        <form onSubmit={submit} style={{ display: "grid", gap: 16 }}>
          <div className="stars" style={{ display: "flex", justifyContent: "center", gap: 8 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button 
                type="button" 
                key={n} 
                onClick={() => setRating(n)} 
                style={{ background: "none", border: "none", fontSize: 40, cursor: "pointer", color: n <= rating ? "var(--gold)" : "var(--line)", padding: 0, lineHeight: 1 }}
              >
                ★
              </button>
            ))}
          </div>
          
          <div>
            <label>Comments</label>
            <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="One thing that would make this easier..." />
          </div>
          
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn primary" style={{ flex: 1 }} disabled={busy}>Send</button>
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}