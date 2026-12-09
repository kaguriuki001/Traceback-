import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { isKsgEmail } from "../middleware/auth.js";

const router = express.Router();

function sign(user) {
  const email = user.email || (user.username === "admin" ? "admin@ksg.ac.ke" : "");
  const token = jwt.sign(
    { id: user._id, role: user.role, username: user.username, email },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
  return { token, id: user._id, role: user.role, username: user.username, email };
}

router.post("/register", async (req, res) => {
  try {
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").toLowerCase().trim();
    const password = String(req.body.password || "");
    if (!username || !email || !password)
      return res.status(400).json({ msg: "Username, email and password are required" });
    if (!isKsgEmail(email))
      return res.status(400).json({ msg: "Only @ksg.ac.ke email addresses are allowed" });
    if (password.length < 6)
      return res.status(400).json({ msg: "Password must be at least 6 characters" });
    if (await User.findOne({ username }))
      return res.status(400).json({ msg: "Username already taken" });
    if (await User.findOne({ email }))
      return res.status(400).json({ msg: "Email already registered" });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hash, role: "user" });
    res.status(201).json(sign(user));
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const identifier = String(req.body.username || req.body.email || "").trim();
    const password = String(req.body.password || "");
    if (!identifier || !password)
      return res.status(400).json({ msg: "Username/email and password are required" });
    let user = await User.findOne({ username: identifier });
    if (!user) user = await User.findOne({ email: identifier.toLowerCase() });
    if (!user) return res.status(400).json({ msg: "Invalid credentials" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ msg: "Invalid credentials" });
    res.json(sign(user));
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: "Server error" });
  }
});

export default router;

