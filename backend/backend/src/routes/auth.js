import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const router = express.Router();
const sign = (user) => jwt.sign({ id: user._id, role: user.role, username: user.username }, process.env.JWT_SECRET, { expiresIn: "8h" });

router.get("/config", (_req, res) => res.json({ googleEnabled: false }));

router.post("/signup", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ msg: "Credentials required" });
    const exists = await User.findOne({ username: username.toLowerCase() });
    if (exists) return res.status(409).json({ msg: "Account exists. Log in." });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ username: username.toLowerCase(), password: hash, role: "staff", provider: "local" });
    res.status(201).json({ token: sign(user), id: user._id, role: user.role, username: user.username });
  } catch (err) { res.status(500).json({ msg: "Signup error" }); }
});

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const user = await User.findOne({ username: String(username).trim().toLowerCase() });
    if (!user || !user.password) return res.status(400).json({ msg: "Invalid credentials" });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ msg: "Invalid credentials" });
    res.json({ token: sign(user), id: user._id, role: user.role || "staff", username: user.username });
  } catch (err) { res.status(500).json({ msg: "Login error" }); }
});

export default router;