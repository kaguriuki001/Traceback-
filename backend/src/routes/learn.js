import express from "express";
import * as models from "../models/index.js";
const router = express.Router();

/* ── POST /api/learn/event ── log ANY user signal */
router.post("/event", async (req, res) => {
  const { type, meta } = req.body || {};
  if (!type) return res.status(400).json({ msg: "type required" });
  try {
    const { Event } = models;
    if (Event && typeof Event.create === "function") {
      await Event.create({ type, payload: meta || {}, createdAt: new Date() });
    }
  } catch {}
  res.json({ ok: true });
});

/* ── GET /api/learn/suggestions?q= → "did you mean X?" ── */
router.get("/suggestions", async (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  if (!q || q.length < 3) return res.json({ suggestions: [] });
  try {
    const { Item } = models;
    const items = Item ? await Item.find({}).lean().catch(() => []) : [];
    const vocab = new Set();
    for (const it of items) {
      if (it.title) it.title.toLowerCase().split(/\s+/).forEach(w => w.length > 2 && vocab.add(w));
      if (it.category) vocab.add(it.category.toLowerCase());
    }
    const lev = (a, b) => {
      const m = a.length, n = b.length;
      const d = Array.from({ length: m + 1 }, (_, i) => Array(n + 1).fill(0).map((_, j) => i === 0 ? j : j === 0 ? i : 0));
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
        d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
      return d[m][n];
    };
    const suggestions = [...vocab]
      .map(w => ({ w, dist: lev(q, w) }))
      .filter(x => x.dist > 0 && x.dist <= 2)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3)
      .map(x => x.w);
    res.json({ suggestions });
  } catch { res.json({ suggestions: [] }); }
});

/* ── GET /api/learn/insights → admin panel signals ── */
router.get("/insights", async (_req, res) => {
  const out = { signals: {}, recent: [] };
  try {
    const { Event } = models;
    const ev = Event ? await Event.find({}).sort({ createdAt: -1 }).limit(300).lean().catch(() => []) : [];
    out.recent = ev.slice(0, 10).map(e => ({ type: e.type, at: e.createdAt, meta: e.payload }));
    const counts = {};
    ev.forEach(e => { counts[e.type] = (counts[e.type] || 0) + 1; });
    out.signals = counts;
  } catch {}
  res.json(out);
});

export default router;