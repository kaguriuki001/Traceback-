import express from "express";
import * as models from "../models/index.js";
import { sendMatchEmail, mailerStatus } from "../services/mailer.js";

const router = express.Router();
const { Item, Event } = models;

/* ─── IP + UA capture (proxy-aware) ─── */
const getClientIp = (req) => {
  const xf = req.headers["x-forwarded-for"];
  if (xf) return String(xf).split(",")[0].trim();
  return req.ip || req.socket?.remoteAddress || "unknown";
};
const getUA = (req) => String(req.headers["user-agent"] || "").slice(0, 300);

/* ─── Simple in-memory rate limiter ─── */
const buckets = new Map();
const rateCheck = (key, limit, windowMs) => {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (entry.count >= limit) return { ok: false, remaining: 0 };
  entry.count++;
  return { ok: true, remaining: limit - entry.count };
};

/* ─── safe helpers ─── */
const unwrap = async (q) => {
  if (!q) return [];
  if (typeof q.lean === "function") q = q.lean();
  if (typeof q.exec === "function") return await q.exec();
  return await q;
};
const safeFind = async (query = {}) => {
  if (!Item || typeof Item.find !== "function") return [];
  try { return await unwrap(Item.find(query)); } catch { return []; }
};
const safeFindOne = async (query) => {
  if (!Item || typeof Item.findOne !== "function") return null;
  try { return await unwrap(Item.findOne(query)); } catch { return null; }
};
const safeCreate = async (doc) => {
  if (!Item) throw new Error("Item model missing");
  if (typeof Item.create === "function") return await Item.create(doc);
  if (typeof Item.insert === "function") return await Item.insert(doc);
  throw new Error("No create method");
};
const safeUpdate = async (id, updates) => {
  const clean = {};
  for (const [k, v] of Object.entries(updates || {})) {
    if (k === "_id" || k.startsWith("$")) continue;
    clean[k] = v;
  }
  if (Object.keys(clean).length === 0) throw new Error("No fields to update");
  if (typeof Item.findByIdAndUpdate === "function") {
    try { return await Item.findByIdAndUpdate(id, clean, { new: true }); } catch {}
  }
  if (typeof Item.updateOne === "function") {
    try { return await Item.updateOne({ _id: id }, clean); } catch {}
  }
  if (typeof Item.update === "function") {
    try { return await Item.update({ _id: id }, clean); } catch {}
  }
  throw new Error("No usable update method");
};
const safeDelete = async (id) => {
  if (typeof Item.remove === "function") return await Item.remove({ _id: id });
  if (typeof Item.findByIdAndRemove === "function") return await Item.findByIdAndRemove(id);
  if (typeof Item.deleteOne === "function") return await Item.deleteOne({ _id: id });
  throw new Error("No delete method");
};

/* ─── GET /api/items/mailer-status ─── */
router.get("/mailer-status", (_req, res) => res.json(mailerStatus()));

/* ─── GET /api/items/claims — admin audit list ─── */
router.get("/claims", async (_req, res) => {
  try {
    const claimed = await safeFind({ status: "claimed" });
    res.json(
      claimed.map((i) => ({
        _id: i._id,
        title: i.title,
        category: i.category,
        type: i.type,
        status: i.status,
        claimedBy: i.claimedBy || null,
        claimedAt: i.claimedAt || null,
        claimIp: i.claimIp || null,
        claimUserAgent: i.claimUserAgent || null,
        verified: !!i.verified,
        flagged: !!i.flagged,
        reportedBy: i.reportedBy || null,
        reportedIp: i.reportedIp || null,
      }))
    );
  } catch (err) {
    res.status(500).json({ msg: err?.message || "Load failed" });
  }
});

/* ─── GET /api/items ─── */
router.get("/", async (req, res) => {
  try {
    const { q = "", category = "" } = req.query;
    let out = await safeFind({});
    if (q) {
      const n = String(q).toLowerCase();
      out = out.filter(i =>
        (i.title || "").toLowerCase().includes(n) ||
        (i.description || "").toLowerCase().includes(n)
      );
    }
    if (category) out = out.filter(i => i.category === category);
    res.json(out);
  } catch (err) {
    res.status(500).json({ msg: err?.message || "Load failed" });
  }
});

/* ─── POST /api/items ─── */
router.post("/", async (req, res) => {
  try {
    const b = req.body || {};
    const title = String(b.title || "").trim();
    const category = String(b.category || "").trim();
    const type = String(b.type || "").toLowerCase();
    const ip = getClientIp(req);

    if (!title) return res.status(400).json({ msg: "Title is required" });
    if (!category) return res.status(400).json({ msg: "Category is required" });
    if (!["lost", "found"].includes(type))
      return res.status(400).json({ msg: "type must be 'lost' or 'found'" });
    if (type === "found" && !b.image)
      return res.status(400).json({ msg: "Photo is required for found items" });

    const doc = {
      title, category, type,
      description: b.description || "",
      location: b.location || "",
      date: b.date || "",
      image: b.image || "",
      holder: b.holder || "",
      status: "open",
      reportedBy: b.reportedBy || b.username || "guest",
      email: b.email || "",
      reportedIp: ip,
      reportedUserAgent: getUA(req),
      createdAt: new Date(),
    };
    const created = await safeCreate(doc);

    if (Event && typeof Event.create === "function")
      Event.create({
        type: `report_${type}_success`,
        payload: { title, category, ip },
        createdAt: new Date(),
      }).catch(() => {});

    if (type === "found") {
      const lostItems = await safeFind({ type: "lost" });
      const n = title.toLowerCase();
      const matches = lostItems.filter(i => {
        const t = (i.title || "").toLowerCase();
        return t && (t.includes(n) || n.includes(t));
      });
      if (matches.length === 0) console.log(`ℹ No lost matches yet for "${title}"`);
      for (const m of matches) {
        const to = m.email || m.reportedBy;
        if (to && /@/.test(to)) {
          sendMatchEmail({ to, itemTitle: title, itemLocation: b.location, itemHolder: b.holder }).catch(() => {});
        }
        try {
          await safeUpdate(m._id, { matchedTo: created._id || created.id, autoMatched: true });
        } catch {}
      }
    }

    res.status(201).json(created);
  } catch (err) {
    console.error("POST /api/items error:", err?.message || err);
    res.status(500).json({ msg: err?.message || "Create failed" });
  }
});

/* ─── PATCH /api/items/:id — claim with verification + IP ─── */
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body || {};
    const ip = getClientIp(req);
    const ua = getUA(req);

    const existing = await safeFindOne({ _id: id });
    if (!existing) return res.status(404).json({ msg: "Item not found" });

    /* ═══ CLAIM ACTION ═══ */
    if (updates.status === "claimed") {
      /* Already claimed or collected */
      if (["claimed", "collected"].includes(existing.status)) {
        return res.status(409).json({ msg: "Item is already claimed by someone" });
      }

      /* KSG email required */
      const email = String(updates.claimedBy || "").trim().toLowerCase();
      if (!/@ksg\.ac\.ke$/i.test(email)) {
        return res.status(400).json({ msg: "Only @ksg.ac.ke emails can claim items" });
      }

      /* Rate limit: 3 per IP per hour */
      const rate = rateCheck(`claim:${ip}`, 3, 60 * 60 * 1000);
      if (!rate.ok) {
        return res.status(429).json({
          msg: "Too many claim attempts from this device. Try again in an hour.",
          claimIp: ip,
        });
      }

      /* Look for matching lost reports */
      const lostReports = await safeFind({ type: "lost" });
      const sameTitleLost = lostReports.filter(
        l => (l.title || "").toLowerCase() === (existing.title || "").toLowerCase()
      );

      /* BLOCK if a lost report exists with a different email */
      const conflicting = sameTitleLost.find(l => {
        const ownerEmail = (l.email || l.reportedBy || "").toLowerCase();
        return ownerEmail && ownerEmail !== email;
      });
      if (conflicting) {
        /* Audit the blocked attempt */
        if (Event && typeof Event.create === "function")
          Event.create({
            type: "claim_blocked_conflict",
            payload: { itemId: id, title: existing.title, attemptedBy: email, ip },
            createdAt: new Date(),
          }).catch(() => {});
        return res.status(403).json({
          msg: "This item is reported lost by a different account. Contact admin to verify ownership.",
          claimIp: ip,
        });
      }

      /* Verify: is there a lost report with SAME email? */
      const verified = sameTitleLost.some(
        l => (l.email || l.reportedBy || "").toLowerCase() === email
      );
      const flagged = !verified; // no matching lost report → needs review

      Object.assign(updates, {
        claimedBy: email,
        claimedAt: new Date().toISOString(),
        claimIp: ip,
        claimUserAgent: ua,
        verified,
        flagged,
      });

      if (Event && typeof Event.create === "function")
        Event.create({
          type: verified ? "claim_verified" : "claim_flagged",
          payload: { itemId: id, title: existing.title, email, ip, verified },
          createdAt: new Date(),
        }).catch(() => {});
    }

    /* ═══ COLLECT ACTION ═══ */
    if (updates.status === "collected") {
      updates.collectedIp = ip;
      updates.collectedAt = new Date().toISOString();
    }

    /* Whitelist fields */
    const allowed = [
      "status", "claimedBy", "claimNote", "claimedAt",
      "claimIp", "claimUserAgent", "verified", "flagged",
      "collectedAt", "collectedIp",
    ];
    const clean = {};
    for (const k of allowed) if (k in updates) clean[k] = updates[k];

    await safeUpdate(id, clean);
    res.json({
      ok: true,
      ...clean,
      claimIp: ip,
    });
  } catch (err) {
    console.error("PATCH /api/items error:", err?.message || err);
    res.status(500).json({ msg: err?.message || "Update failed" });
  }
});

/* ─── DELETE /api/items/:id — collect with IP audit ─── */
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const ip = getClientIp(req);
    const existing = await safeFindOne({ _id: id });
    if (!existing) return res.status(404).json({ msg: "Item not found" });

    if (Event && typeof Event.create === "function") {
      await Event.create({
        type: "item_collected",
        payload: {
          itemId: id,
          title: existing.title,
          category: existing.category,
          type: existing.type,
          claimedBy: existing.claimedBy || null,
          claimIp: existing.claimIp || null,
          collectedIp: ip,
          collectedAt: new Date().toISOString(),
        },
        createdAt: new Date(),
      }).catch(() => {});
    }

    await safeDelete(id);
    console.log(
      `🗑 Collected & deleted: "${existing.title}" · claimedBy=${existing.claimedBy || "?"} · claimIp=${existing.claimIp || "?"} · collectedIp=${ip}`
    );
    res.json({ ok: true, msg: "Collected and removed" });
  } catch (err) {
    console.error("DELETE /api/items error:", err?.message || err);
    res.status(500).json({ msg: err?.message || "Delete failed" });
  }
});

export default router;