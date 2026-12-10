import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { logIP } from "../middleware/ipLogger.js";
import { Item, Claim, Feedback, Event } from "../models/index.js";
import { getSetting } from "../utils/settings.js";

const router = express.Router();

router.post("/events", protect, logIP, async (req, res) => {
  const { type = "view", target = "", meta = {} } = req.body || {};
  await Event.create({
    type: String(type).slice(0, 40),
    target: String(target).slice(0, 80),
    meta,
    userId: req.user.id,
    username: req.user.username || "user",
    role: req.user.role,
    ipAddress: req.ipAddress,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ ok: true });
});

// Personal insights — anyone can see their own aggregate
router.get("/insights", protect, async (req, res) => {
  const events = await Event.find({ userId: req.user.id });
  const byType = {};
  for (const e of events) byType[e.target || e.type] = (byType[e.target || e.type] || 0) + 1;
  const ranked = Object.entries(byType).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => ({ section: k, count: v }));
  const claims = await Claim.find({ claimant: req.user.id });
  const feedback = await Feedback.find({ userId: req.user.id });
  res.json({ ranked, totalEvents: events.length, myClaims: claims.length, myFeedback: feedback.length });
});

router.get("/summary", protect, adminOnly, async (_req, res) => {
  const items = await Item.find({});
  const claims = await Claim.find({});
  const feedback = await Feedback.find({});
  const events = await Event.find({});

  const live = items.filter((i) => i.status !== "archived");
  const byStatus = {}, byCategory = {}, hotspots = {};
  for (const i of live) {
    byStatus[i.status] = (byStatus[i.status] || 0) + 1;
    byCategory[i.category || "Other"] = (byCategory[i.category || "Other"] || 0) + 1;
    if (i.locationFound) hotspots[i.locationFound] = (hotspots[i.locationFound] || 0) + 1;
  }
  const sorted = events.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const avgRating = feedback.length ? (feedback.reduce((s, f) => s + (Number(f.rating) || 0), 0) / feedback.length).toFixed(1) : "0.0";

  res.json({
    totals: {
      items: live.length, returned: live.filter((i) => i.status === "returned").length,
      claims: claims.length, pendingClaims: claims.filter((c) => c.status === "pending").length,
      feedback: feedback.length, events: events.length, archived: items.length - live.length,
    },
    byStatus, byCategory,
    hotspots: Object.entries(hotspots).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([location, count]) => ({ location, count })),
    recentEvents: sorted.slice(-25).reverse(),
    avgRating,
    feedbackEnabled: (await getSetting("feedbackEnabled", true)) !== false,
  });
});

// CSV export — admin
router.get("/export.csv", protect, adminOnly, async (_req, res) => {
  const items = await Item.find({});
  const headers = ["ref", "title", "category", "status", "locationFound", "campus", "reporterName", "reporterEmail", "ipAddress", "createdAt"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = items.map((i) => headers.map((h) => esc(i[h])).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="ksg-lostfound-${new Date().toISOString().slice(0,10)}.csv"`);
  res.send(csv);
});

export default router;
