import { useState } from "react";
import api, { trackEvent } from "../api/api.js";

const CATEGORIES = [
  "Electronics", "Documents", "Clothing", "Accessories",
  "Keys", "Bags", "Stationery", "Other",
];

export default function ReportLostForm({ notify, onDone }) {
  const [form, setForm] = useState({
    title: "", category: "", description: "",
    location: "", date: "", image: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!form.title.trim()) return setErr("Item name is required");
    if (!form.category) return setErr("Please choose a category");
    setBusy(true);
    try {
      await api.post("/items", { ...form, type: "lost", status: "open" });
      trackEvent("report_lost_success", { title: form.title, category: form.category });
      notify?.("Lost item reported — we'll auto-match found items for you.");
      onDone?.();
    } catch (e2) {
      const msg = e2?.response?.data?.msg || e2?.message || "Submit failed";
      setErr(msg);
      trackEvent("report_lost_failed", { msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="report-form" onSubmit={submit}>
      <header className="form-header">
        <div className="form-icon">🔍</div>
        <div>
          <h2>Report a Lost Item</h2>
          <p>Our AI compares your report against found items and emails you on a match.</p>
        </div>
      </header>

      <section className="form-section">
        <div className="form-row">
          <label className="form-field">
            <span>Item name *</span>
            <input value={form.title} onChange={e => set("title", e.target.value)}
              placeholder="e.g. Black Laptop" required />
          </label>
          <label className="form-field">
            <span>Category *</span>
            <select value={form.category} onChange={e => set("category", e.target.value)} required>
              <option value="">Select category</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <label className="form-field">
          <span>Description</span>
          <textarea value={form.description} onChange={e => set("description", e.target.value)}
            rows={3} placeholder="Distinguishing features, brand, color…" />
        </label>
      </section>

      <section className="form-section">
        <div className="form-row">
          <label className="form-field">
            <span>Last seen location</span>
            <input value={form.location} onChange={e => set("location", e.target.value)}
              placeholder="e.g. Library, Block C" />
          </label>
          <label className="form-field">
            <span>Date lost</span>
            <input type="date" value={form.date} onChange={e => set("date", e.target.value)} />
          </label>
        </div>
        <label className="form-field">
          <span>Image URL (optional)</span>
          <input value={form.image} onChange={e => set("image", e.target.value)}
            placeholder="https://…" />
        </label>
      </section>

      {err && <div className="form-error">{err}</div>}

      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? "Submitting…" : "Report Lost Item"}
        </button>
      </div>
    </form>
  );
}