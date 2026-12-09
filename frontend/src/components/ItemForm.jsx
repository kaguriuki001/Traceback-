import { useState } from "react";
import api from "../api/api.js";

export default function ItemForm({ onCreated }) {
  const [form, setForm] = useState({ title: "", description: "", locationFound: "", type: "found" });
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onFile = (e) => {
    const f = e.target.files && e.target.files[0];
    setPhoto(f || null);
    setPreview(f ? URL.createObjectURL(f) : "");
  };
  const onSubmit = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("description", form.description);
      fd.append("locationFound", form.locationFound);
      fd.append("type", form.type);
      if (photo) fd.append("photo", photo);
      await api.post("/items", fd);
      setForm({ title: "", description: "", locationFound: "", type: "found" });
      setPhoto(null); setPreview("");
      if (onCreated) onCreated();
    } catch (err) {
      setError(err?.response?.data?.msg || "Could not post item. Login with @ksg.ac.ke email and try again.");
    } finally { setBusy(false); }
  };
  return (
    <div className="card form-card">
      <h3>Report an item</h3>
      {error && <p className="error">{error}</p>}
      <form onSubmit={onSubmit}>
        <input placeholder="Title e.g. Black wallet" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <input placeholder="Location found / last seen" value={form.locationFound} onChange={(e) => setForm({ ...form, locationFound: e.target.value })} />
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="found">Found</option>
          <option value="lost">Lost</option>
        </select>
        <input type="file" accept="image/*" onChange={onFile} />
        {preview && <img src={preview} alt="Preview" style={{ maxWidth: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 10, marginTop: 8 }} />}
        <button type="submit" disabled={busy}>{busy ? "Posting..." : "Post item"}</button>
      </form>
    </div>
  );
}
