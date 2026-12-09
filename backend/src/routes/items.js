import express from "express";
import { protect } from "../middleware/auth.js";
import { logIP } from "../middleware/ipLogger.js";
import { Item } from "../models/index.js";

const router = express.Router();

router.post("/", protect, logIP, async (req, res) => {
  const { title, description, locationFound } = req.body;
  const item = await Item.create({
    title,
    description,
    locationFound,
    reportedBy: req.user.id,
    ipAddress: req.ipAddress,
  });
  res.status(201).json(item);
});

router.get("/", protect, async (_, res) => {
  const items = await Item.find({});
  res.json(items);
});

export default router;
