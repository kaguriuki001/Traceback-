import { useState } from "react";
import api, { trackEvent } from "../api/api.js";

const CATEGORIES = [
  "Electronics", "Documents", "Clothing", "Accessories",
  "Keys", "Bags", "Stationery", "Other",
];

/* downsize + JPEG-compress any image file to ~100-200kb */
const compressImage = (file, maxDim = 900, quality = 0.75) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function ReportForm({ notify, onDone }) {
  const [form, setForm] = useState({
    title: "", category: "", description: "",
    location: "", date: "", image: "", holder: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErr("Please select an image file");
      return;
    }
    setErr("");
    try {
      const dataUrl = await compressImage(file);
      set("image", dataUrl);
    } catch {
      setErr("Could not read that image — try a different file");
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!form.title.trim()) return setErr("Item name is required");
    if (!form.category) return setErr("Please choose a category");
    if (!form.image) return setErr("Please upload a photo of the found item");
    setBusy(true);
    try {
      await api.post("/items", { ...form, type: "found", status: "open" });
      trackEvent("report_found_success", { title: form.title, category: form.category });
      notify?.("Found item logged — auto-email sent to matching lost reports.");
      onDone?.();
    } catch (e2) {
      const msg = e2?.response?.data?.msg || e2?.message || "Submit failed";
      setErr(msg);
      trackEvent("report_found_failed", { msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="report-form" onSubmit={submit}>
      <header className="form-header">
        <div className="form-icon" style={{ background: "var(--green-soft)", borderColor: "var(--green)" }}>📦</div>
        <div>
          <h2>Log a Found Item</h2>
          <p>Every found item is auto-matched against lost reports and notifies the owner by email.</p>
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
            rows={3} placeholder="Physical details, brand, condition…" />
        </label>
      </section>

      <section className="form-section">
        <label className="form-field">
          <span>Photo of the item * (required)</span>
          <input type="file" accept="image/*" onChange={handleFile} required={!form.image} />
          {form.image && (
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 12 }}>
              <img src={form.image} alt="preview"
                style={{ maxHeight: 140, borderRadius: 10, border: "1px solid var(--line)" }} />
              <button type="button" className="btn ghost tiny" onClick={() => set("image", "")}>
                Remove photo
              </button>
            </div>
          )}
        </label>

        <div className="form-row">
          <label className="form-field">
            <span>Found location</span>
            <input value={form.location} onChange={e => set("location", e.target.value)}
              placeholder="e.g. Cafeteria, Block A" />
          </label>
          <label className="form-field">
            <span>Date found</span>
            <input type="date" value={form.date} onChange={e => set("date", e.target.value)} />
          </label>
        </div>
        <label className="form-field">
          <span>Current holder / office</span>
          <input value={form.holder} onChange={e => set("holder", e.target.value)}
            placeholder="e.g. Margaret Konia's Office" />
        </label>
      </section>

      {err && <div className="form-error">{err}</div>}

      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? "Submitting…" : "Log Found Item"}
        </button>
      </div>
    </form>
  );
}