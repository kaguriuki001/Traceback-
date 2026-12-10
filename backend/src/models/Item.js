import express from "express";
import { protect, staffOnly, adminOnly } from "../middleware/auth.js";
import { logIP } from "../middleware/ipLogger.js";
import { Item, Claim, LostReport } from "../models/index.js";
import { KSG_LOCATIONS, CAMPUSES } from "../config/locations.js";
import { sendMatchEmail } from "../utils/mailer.js";

const router = express.Router();
const CATEGORIES = ["Electronics", "Documents", "Keys", "Bags", "Clothing", "Books", "Jewellery", "Other"];
const STATUSES = ["unclaimed", "claimed", "collected"];

const norm = (s = "") => String(s).toLowerCase().replace(/[^a-z0-9\s]/g, " ");
const tokens = (s = "") => norm(s).split(/\s+/).filter((t) => t.length > 2);

const score = (item, q) => {
  const qt = tokens(q);
  if (!qt.length) return 0;
  const hay = tokens([item.title, item.description, item.category, item.locationFound, (item.tags || []).join(" ")].join(" "));
  const set = new Set(hay);
  let hits = 0;
  for (const t of qt) {
    if (set.has(t)) hits += 2;
    else if (hay.some((h) => h.startsWith(t) || t.startsWith(h))) hits += 1;
  }
  return Math.round((hits / (qt.length * 2)) * 100);
};

const makeRef = async () => {
  const all = await Item.find({});
  return "KSG-LF-" + new Date().getFullYear() + "-" + String(all.length + 1).padStart(4, "0");
};

router.get("/meta", (_req, res) => {
  res.json({ categories: CATEGORIES, statuses: STATUSES, campuses: CAMPUSES, locations: KSG_LOCATIONS });
});

// PUBLIC: Browse
router.get("/", async (req, res) => {
  try {
    const { q = "", category = "", status = "", campus = "" } = req.query;
    const query = { status: { $ne: "collected" } };
    if (category) query.category = category;
    if (status) query.status = status;
    if (campus) query.campus = campus;

    let items = await Item.find(query);
    if (q) items = items.map((i) => ({ ...i, matchScore: score(i, q) })).filter((i) => i.matchScore > 0).sort((a, b) => b.matchScore - a.matchScore);
    else items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    
    res.json(items.map(({ reportedBy, ipAddress, userAgent, reporterEmail, ...rest }) => rest));
  } catch {
    res.status(500).json({ msg: "Could not load items" });
  }
});

// PUBLIC: Report LOST item (Triggers auto-match later)
router.post("/lost", logIP, async (req, res) => {
  const { title, description = "", category = "Other", reporterEmail = "" } = req.body || {};
  if (!title || String(title).trim().length < 3) return res.status(400).json({ msg: "Title must be at least 3 characters" });
  if (!reporterEmail.endsWith("@ksg.ac.ke")) return res.status(400).json({ msg: "You must use your official @ksg.ac.ke email" });

  const doc = {
    title: String(title).trim(), description: String(description),
    category, reporterEmail, status: "searching", createdAt: new Date().toISOString()
  };
  await LostReport.create(doc);
  res.status(201).json({ ok: true, msg: "Lost item reported. We will email you if it is found." });
});

// STAFF: Report FOUND item (Triggers auto-match emails)
router.post("/", protect, staffOnly, logIP, async (req, res) => {
  const { title, description = "", category = "Other", locationFound = "", locationName = "", campus = "Lower Kabete", tags = [], image = "" } = req.body || {};
  if (!title || String(title).trim().length < 3) return res.status(400).json({ msg: "Title must be at least 3 characters" });

  const loc = KSG_LOCATIONS[locationName];
  const doc = {
    ref: await makeRef(), title: String(title).trim(), description: String(description),
    category, locationFound: String(locationFound || locationName), locationName,
    coords: loc ? { lat: loc.lat, lng: loc.lng } : null, campus,
    tags: Array.isArray(tags) ? tags.slice(0, 8) : [], image: image || "",
    status: "unclaimed", reportedBy: req.user.id, reporterName: req.user.username || "staff",
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  
  const newItem = await Item.create(doc);

  // 🔥 AUTO-EMAIL MATCHING LOGIC
  const lostReports = await LostReport.find({ status: "searching" });
  for (const report of lostReports) {
    const match = score(newItem, report.title + " " + report.description);
    if (match >= 60) { // 60% threshold for auto-email
      await sendMatchEmail(report.reporterEmail, newItem.title, newItem.ref);
      await LostReport.update({ _id: report._id }, { status: "matched" });
    }
  }

  res.status(201).json(newItem);
});

// PUBLIC: File a claim
router.post("/:id/claims", logIP, async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id });
  if (!item) return res.status(404).json({ msg: "Item not found" });
  if (item.status !== "unclaimed") return res.status(400).json({ msg: "This item is already claimed or collected" });

  const { claimantName = "", claimantEmail = "", claimantPhone = "", message = "", consent = false } = req.body || {};
  if (String(claimantName).trim().length < 2) return res.status(400).json({ msg: "Please enter your full name" });
  if (!claimantEmail.endsWith("@ksg.ac.ke")) return res.status(400).json({ msg: "You must use your official @ksg.ac.ke email" });
  if (String(message).trim().length < 10) return res.status(400).json({ msg: "Describe something only the owner would know" });
  if (!consent) return res.status(400).json({ msg: "Please tick the consent box" });

  const recent = await Claim.findOne({ itemId: item._id, claimantEmail: String(claimantEmail).toLowerCase().trim() });
  if (recent) return res.status(409).json({ msg: "A claim from this email is already on file" });

  const claim = await Claim.create({
    itemId: item._id, itemRef: item.ref, itemTitle: item.title,
    claimantName: String(claimantName).trim(), claimantEmail: String(claimantEmail).toLowerCase().trim(),
    claimantPhone: String(claimantPhone).trim(), message: String(message).trim(),
    status: "pending", ipAddress: req.ipAddress, createdAt: new Date().toISOString(),
  });
  res.status(201).json({ ok: true, claimRef: claim._id, itemRef: item.ref });
});

router.patch("/:id/collect", logIP, async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id });
  if (!item) return res.status(404).json({ msg: "Item not found" });
  await Item.update({ _id: item._id }, { status: "collected", collectedAt: new Date().toISOString(), collectedIp: req.ipAddress });
  res.json({ ok: true, msg: "Item marked as collected" });
});

router.patch("/:id", protect, async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id });
  if (!item) return res.status(404).json({ msg: "Item not found" });
  if (item.reportedBy !== req.user.id && req.user.role !== "admin") return res.status(403).json({ msg: "Not allowed" });
  
  const status = req.body?.status;
  if (!STATUSES.includes(status)) return res.status(400).json({ msg: "Invalid status" });
  
  await Item.update({ _id: item._id }, { status, updatedAt: new Date().toISOString() });
  res.json({ ok: true, status });
});

export default router;