import express from "express";
import * as models from "../models/index.js";

const router = express.Router();
const { User } = models;

router.get("/users", async (_req, res) => {
  try {
    if (!User || typeof User.find !== "function") {
      return res.json({ users: [] });
    }
    const users = await User.find({})
      .select("username email role provider createdAt")
      .lean();
    res.json({ users });
  } catch (err) {
    res.status(500).json({ users: [], msg: err?.message || "Failed to load users" });
  }
});

export default router;