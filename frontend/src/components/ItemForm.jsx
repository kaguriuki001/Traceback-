import { useState } from "react";
import api from "../api/api.js";

export default function ItemForm({ onCreated }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    locationFound: "",
    photo: null,               // ← new field
  });
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const onChangeFile = (e) => {
    const file = e.target.files[0];
    setForm((prev) => ({ ...prev, photo: file }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setUploading(true);
    try {
      const payload = new FormData();
      payload.append("title", form.title);
      payload.append("description", form.description);
      payload.append("locationFound", form.locationFound);
      if (form.photo) payload.append("photo", form.photo);

      await api.post("/items", payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setForm({ title: "", description: "", locationFound: "", photo: null });
      if (onCreated) onCreated();
    } catch (err) {
      setError(err.response?.data?.msg || "Failed to save item");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card">
      <h3>Report Found Item</h3>
      {error && <p className="error">{error}</p>}
      <form onSubmit={onSubmit}>
        <input
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <input
          placeholder="Location found"
          value={form.locationFound}
          onChange={(e) => setForm({ ...form, locationFound: e.target.value })}
        />
        <label style={{ display: "block", marginTop: "8px" }}>
          Photo (optional):
          <input type="file" accept="image/*" onChange={onChangeFile} />
        </label>

        <button type="submit" disabled={uploading}>
          {uploading ? "Saving…" : "Save Item"}
        </button>
      </form>
    </div>
  );
}
