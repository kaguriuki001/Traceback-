import { useState } from "react";
import api from "../api/api.js";

export default function FeedbackForm() {
  const [form, setForm] = useState({ comment: "", rating: 5 });
  const [msg, setMsg] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      await api.post("/feedback", {
        comment: form.comment,
        rating: Number(form.rating),
      });
      setForm({ comment: "", rating: 5 });
      setMsg("Feedback saved");
    } catch (err) {
      setMsg(err.response?.data?.msg || "Failed to save feedback");
    }
  };

  return (
    <div className="card">
      <h3>Feedback</h3>
      {msg && <p>{msg}</p>}
      <form onSubmit={onSubmit}>
        <input
          placeholder="Comment"
          value={form.comment}
          onChange={(e) => setForm({ ...form, comment: e.target.value })}
        />
        <input
          type="number"
          min="1"
          max="5"
          value={form.rating}
          onChange={(e) => setForm({ ...form, rating: e.target.value })}
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}
