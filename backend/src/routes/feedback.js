import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { Feedback } from "../models/index.js";

const router = express.Router();

router.post("/", protect, async (req, res) => {
  const { comment, rating } = req.body;
  const fb = await Feedback.create({
    user: req.user.id,
    comment,
    rating,
  });
  res.status(201).json(fb);
});

router.put("/toggle", protect, adminOnly, async (req, res) => {
  const { enabled } = req.body;
  process.env.ADMIN_FEEDBACK_ENABLED = enabled ? "true" : "false";
  res.json({ feedbackEnabled: enabled });
});

router.get("/", protect, async (req, res) => {
  if (process.env.ADMIN_FEEDBACK_ENABLED !== "true")
    return res.status(403).json({ msg: "Feedback disabled by admin" });

  const list = await Feedback.find({});
  res.json(list);
});

export default router;
