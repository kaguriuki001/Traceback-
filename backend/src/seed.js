import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import { User, Item, Setting } from "./models/index.js";

dotenv.config();
await connectDB();

const ensure = async (username, password, role) => {
  const exists = await User.findOne({ username });
  if (exists) {
    await User.update({ _id: exists._id }, { role, password: await bcrypt.hash(password, 10) });
    console.log(`Updated: ${username} (${password}) — role: ${role}`);
  } else {
    const hash = await bcrypt.hash(password, 10);
    await User.create({ username, password: hash, role, provider: "local", createdAt: new Date().toISOString() });
    console.log(`Created: ${username} (${password}) — role: ${role}`);
  }
};

console.log("Seeding users...");
await ensure("admin", "AdminPass123", "admin");
await ensure("staff", "StaffPass123", "staff");

const existing = await Item.find({});
if (existing.length === 0) {
  const admin = await User.findOne({ username: "admin" });
  await Item.create({
    ref: "KSG-LF-2026-0001", title: "Demo Laptop Charger", description: "65W USB-C charger",
    category: "Electronics", locationFound: "Library", status: "unclaimed", 
    reporterName: "admin", reportedBy: admin._id, createdAt: new Date().toISOString()
  });
}

const fb = await Setting.findOne({ key: "feedbackEnabled" });
if (!fb) await Setting.create({ key: "feedbackEnabled", value: false });

console.log("Seed complete.");
process.exit(0);