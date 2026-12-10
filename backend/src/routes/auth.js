import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const router = express.Router();
const sign = (u) =>
  jwt.sign({ id: u._id, role: u.role, username: u.username }, process.env.JWT_SECRET, { expiresIn: "8h" });

router.get("/config", (_req, res) => res.json({ googleEnabled: false }));

// ── Signup: KSG email only ────────────────────────────────────
router.post("/signup", async (req, res) => {
  try {
    const key = String(req.body?.email || "").trim().toLowerCase();
    const { password } = req.body || {};
    if (!key || !password) return res.status(400).json({ msg: "KSG email and password required" });
    if (!/^[^\s@]+@ksg\.ac\.ke$/i.test(key))
      return res.status(400).json({ msg: "Only @ksg.ac.ke email addresses can register" });
    if (password.length < 6) return res.status(400).json({ msg: "Password must be at least 6 characters" });

    const exists = await User.findOne({ $or: [{ username: key }, { email: key }] });
    if (exists) return res.status(409).json({ msg: "Account exists. Please log in." });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username: key,
      email: key,
      password: hash,
      role: "staff",
      provider: "local",
    });
    res.status(201).json({ token: sign(user), id: user._id, role: user.role, username: user.username, email: user.email });
  } catch (err) { res.status(500).json({ msg: "Signup error" }); }
});

// ── Login: accepts username OR KSG email ─────────────────────
router.post("/login", async (req, res) => {
  try {
    const key = String(req.body?.username || "").trim().toLowerCase();
    const { password } = req.body || {};
    if (!key || !password) return res.status(400).json({ msg: "Credentials required" });

    const user = await User.findOne({ $or: [{ username: key }, { email: key }] });
    if (!user || !user.password) return res.status(400).json({ msg: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ msg: "Invalid credentials" });

    res.json({ token: sign(user), id: user._id, role: user.role || "staff", username: user.username, email: user.email });
  } catch (err) { res.status(500).json({ msg: "Login error" }); }
});

export default router;