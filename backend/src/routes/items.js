import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { protect, requireKsgEmail, adminOnly } from "../middleware/auth.js";
import { logIP } from "../middleware/ipLogger.js";
import { Item } from "../models/index.js";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, "../../uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    cb(null, Date.now() + "-" + Math.round(Math.random() * 1e9) + ext);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed"));
  },
});

router.post("/", protect, requireKsgEmail, upload.single("photo"), logIP, async (req, res) => {
  try {
    const { title, description, locationFound, type } = req.body;
    if (!title || !String(title).trim())
      return res.status(400).json({ msg: "Title is required" });
    const photo = req.file ? "/uploads/" + req.file.filename : (req.body.photo || "");
    const item = await Item.create({
      title: String(title).trim(),
      description: description || "",
      locationFound: locationFound || "",
      type: type === "lost" ? "lost" : "found",
      status: "open",
      photo,
      photoUrl: photo,
      reportedBy: req.user.id,
      reportedByEmail: req.user.email || "",
      ipAddress: req.ipAddress || req.ip || "",
    });
    res.status(201).json(item);
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: "Server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const items = await Item.find({});
    res.json(items);
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: "Server error" });
  }
});

router.patch("/:id/claim", protect, requireKsgEmail, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ msg: "Item not found" });
    if (item.status === "claimed")
      return res.status(400).json({ msg: "Item already claimed" });
    const fields = {
      status: "claimed",
      claimedBy: req.user.id,
      claimedByEmail: req.user.email || "",
      claimedAt: new Date(),
    };
    await Item.updateOne({ _id: req.params.id }, fields);
    const updated = await Item.findById(req.params.id);
    res.json(updated || { ...item, ...fields });
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: "Server error" });
  }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ msg: "Item not found" });
    if (typeof Item.deleteOne === "function") await Item.deleteOne({ _id: req.params.id });
    else if (typeof Item.remove === "function") await Item.remove({ _id: req.params.id });
    res.json({ msg: "Item deleted" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: "Server error" });
  }
});


router.patch("/:id/reopen", protect, adminOnly, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ msg: "Item not found" });
    await Item.updateOne({ _id: req.params.id }, { status: "open", claimedBy: "", claimedByEmail: "", claimedAt: null });
    res.json(await Item.findById(req.params.id));
  } catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});

router.patch("/:id", protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ msg: "Item not found" });
    if (req.user.role !== "admin" && String(item.reportedBy) !== String(req.user.id))
      return res.status(403).json({ msg: "You can only edit your own items" });
    const fields = {};
    if (req.body.title !== undefined) fields.title = String(req.body.title).trim();
    if (req.body.description !== undefined) fields.description = req.body.description || "";
    if (req.body.locationFound !== undefined) fields.locationFound = req.body.locationFound || "";
    if (req.body.type !== undefined) fields.type = req.body.type === "lost" ? "lost" : "found";
    await Item.updateOne({ _id: req.params.id }, fields);
    res.json(await Item.findById(req.params.id));
  } catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});
router.use((err, req, res, next) => {
  if (err) return res.status(400).json({ msg: err.message || "Upload error" });
  next();
});

export default router;

