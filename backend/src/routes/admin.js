import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { getDB } from "../config/db.js";

const router = express.Router();
router.use(protect, adminOnly);

router.get("/stats", async (req, res) => {
  try {
    const db = getDB();
    const users = await db.users.find({});
    const items = await db.items.find({});
    const feedback = await db.feedback.find({});
    res.json({
      users: users.length,
      items: items.length,
      feedback: feedback.length,
      claimed: items.filter((i) => i.status === "claimed").length,
      open: items.filter((i) => i.status !== "claimed").length,
      withPhoto: items.filter((i) => i.photo || i.photoUrl).length,
    });
  } catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});

router.get("/users", async (req, res) => {
  try {
    const users = await getDB().users.find({});
    res.json(users.map((u) => ({ _id: u._id, username: u.username, email: u.email || "", role: u.role || "user" })));
  } catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});

router.patch("/users/:id/role", async (req, res) => {
  try {
    const role = req.body.role === "admin" ? "admin" : "user";
    await getDB().users.update({ _id: req.params.id }, { $set: { role } }, { returnUpdatedDocs: true });
    res.json({ msg: "Role updated", role });
  } catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});

router.delete("/users/:id", async (req, res) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ msg: "You cannot delete yourself" });
    const removed = await getDB().users.remove({ _id: req.params.id }, { multi: false });
    if (!removed) return res.status(404).json({ msg: "User not found or already deleted" });
    res.json({ msg: "User deleted", removed });
  } catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});

router.get("/feedback", async (req, res) => {
  try { res.json(await getDB().feedback.find({})); }
  catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});

router.delete("/feedback/:id", async (req, res) => {
  try {
    const removed = await getDB().feedback.remove({ _id: req.params.id }, { multi: false });
    if (!removed) return res.status(404).json({ msg: "Feedback not found or already deleted" });
    res.json({ msg: "Feedback deleted", removed });
  } catch (e) { console.error(e); res.status(500).json({ msg: "Server error" }); }
});

export default router;
