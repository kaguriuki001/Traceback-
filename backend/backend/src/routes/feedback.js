import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { logIP } from "../middleware/ipLogger.js";
import { Feedback } from "../models/index.js";
import { getSetting, setSetting } from "../utils/settings.js";

const router = express.Router();

// PUBLIC: Check if feedback is enabled (Fixes the 401 error)
router.get("/status", async (_req, res) => {
  res.json({ enabled: (await getSetting("feedbackEnabled", true)) !== false });
});

// PROTECTED: Submit feedback
router.post("/", protect, logIP, async (req, res) => {
  const enabled = (await getSetting("feedbackEnabled", true)) !== false;
  if (!enabled) return res.status(403).json({ msg: "Feedback is currently closed" });
  const { comment = "", rating = 5 } = req.body || {};
  const fb = await Feedback.create({
    comment: String(comment).slice(0, 600),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    userId: req.user.id,
    username: req.user.username || "user",
    role: req.user.role || "guest",
    ipAddress: req.ipAddress,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json(fb);
});

// ADMIN: Toggle feedback
router.put("/toggle", protect, adminOnly, async (req, res) => {
  const enabled = !!req.body?.enabled;
  await setSetting("feedbackEnabled", enabled);
  res.json({ enabled });
});

// ADMIN: Read feedback
router.get("/", protect, adminOnly, async (_req, res) => {
  res.json(await Feedback.find({}));
});

export default router;