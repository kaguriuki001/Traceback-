import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { User } from "../models/index.js";

const router = express.Router();

router.get("/", protect, adminOnly, async (_req, res) => {
  try {
    const users = await User.find({});
    res.json(users.map((u) => ({ _id: u._id, username: u.username, email: u.email, role: u.role, provider: u.provider })));
  } catch (err) {
    res.status(500).json({ msg: "Failed to load users" });
  }
});

router.patch("/:id/role", protect, adminOnly, async (req, res) => {
  const { role } = req.body || {};
  if (!["admin", "staff", "guest"].includes(role)) return res.status(400).json({ msg: "Invalid role" });
  await User.update({ _id: req.params.id }, { role });
  res.json({ ok: true, role });
});

export default router;