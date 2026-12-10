import express from "express";
import * as models from "../models/index.js";
import { mailerStatus } from "../services/mailer.js";

const router = express.Router();
const { Item, Event } = models;

const unwrap = async (q) => {
  if (!q) return [];
  if (typeof q.lean === "function") q = q.lean();
  if (typeof q.exec === "function") return await q.exec();
  return await q;
};

const safeFind = async (Model, query = {}, sort = null, limit = 0) => {
  if (!Model || typeof Model.find !== "function") return [];
  try {
    let q = Model.find(query);
    if (sort) q = q.sort(sort);
    if (limit) q = q.limit(limit);
    return await unwrap(q);
  } catch { return []; }
};

const buildSummary = async () => {
  const out = {
    total: 0, open: 0, claimed: 0, collected: 0, autoMatches: 0,
    topCategories: [], topSearches: [], recentEvents: [],
    generatedAt: new Date().toISOString(),
    mailer: mailerStatus(),
  };

  const items = await safeFind(Item);
  out.total = items.length;
  out.claimed = items.filter(i => i.status === "claimed").length;
  out.open = out.total - out.claimed;
  out.autoMatches = items.filter(i => i.matchedTo || i.autoMatched === true).length;

  const cats = {};
  for (const it of items) {
    const c = (it.category || "Uncategorized").trim();
    cats[c] = (cats[c] || 0) + 1;
  }
  out.topCategories = Object.entries(cats)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const events = await safeFind(Event, {}, { createdAt: -1 }, 500);

  /* collected count comes from events, since collected items are deleted */
  out.collected = events.filter(e => e.type === "item_collected").length;

  out.recentEvents = events.slice(0, 8).map(e => ({ type: e.type, at: e.createdAt }));

  const sMap = {};
  events
    .filter(e => (e.type || "").toLowerCase() === "search")
    .forEach(e => {
      const q = e.payload?.q || e.q || "";
      const k = String(q).trim().toLowerCase();
      if (k) sMap[k] = (sMap[k] || 0) + 1;
    });
  out.topSearches = Object.entries(sMap)
    .map(([q, count]) => ({ q, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return out;
};

router.get("/summary", async (_req, res) => res.json(await buildSummary()));
router.get("/learning", async (_req, res) => res.json(await buildSummary()));

router.post("/event", async (req, res) => {
  const { type, meta } = req.body || {};
  if (!type) return res.status(400).json({ msg: "type required" });
  try {
    if (Event && typeof Event.create === "function") {
      await Event.create({ type, payload: meta || {}, createdAt: new Date() });
    }
  } catch {}
  res.json({ ok: true });
});

const buildSignals = async () => {
  const out = { signals: {}, recent: [] };
  const ev = await safeFind(Event, {}, { createdAt: -1 }, 300);
  out.recent = ev.slice(0, 10).map(e => ({ type: e.type, at: e.createdAt, meta: e.payload }));
  const c = {};
  ev.forEach(e => { c[e.type] = (c[e.type] || 0) + 1; });
  out.signals = c;
  return out;
};
router.get("/signals", async (_req, res) => res.json(await buildSignals()));
router.get("/insights", async (_req, res) => res.json(await buildSignals()));

router.get("/suggestions", async (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  if (!q || q.length < 3) return res.json({ suggestions: [] });
  try {
    const items = await safeFind(Item);
    const vocab = new Set();
    for (const it of items) {
      if (it.title) it.title.toLowerCase().split(/\s+/).forEach(w => w.length > 2 && vocab.add(w));
      if (it.category) vocab.add(it.category.toLowerCase());
    }
    const lev = (a, b) => {
      const m = a.length, n = b.length;
      const d = Array.from({ length: m + 1 }, (_, i) =>
        Array(n + 1).fill(0).map((_, j) => (i === 0 ? j : j === 0 ? i : 0))
      );
      for (let i = 1; i <= m; i++)
        for (let j = 1; j <= n; j++)
          d[i][j] = Math.min(
            d[i - 1][j] + 1, d[i][j - 1] + 1,
            d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
          );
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

router.get("/", (_req, res) => res.json({ ok: true, service: "analytics", mailer: mailerStatus() }));
export default router;