import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import { User } from "./models/index.js";

dotenv.config();
await connectDB();

const email = "admin@ksg.ac.ke";
const existing = await User.findOne({ username: "admin" });
if (existing) {
  if (!existing.email) {
    if (typeof User.updateOne === "function")
      await User.updateOne({ _id: existing._id }, { email });
    console.log("Admin email set to", email);
  } else {
    console.log("Admin already exists");
  }
} else {
  const hash = await bcrypt.hash("AdminPass123", 10);
  await User.create({ username: "admin", email, password: hash, role: "admin" });
  console.log("Admin user created: admin@ksg.ac.ke / AdminPass123");
}

process.exit(0);
