import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import { User } from "./models/index.js";

dotenv.config();
await connectDB();

const existing = await User.findOne({ username: "admin" });
if (existing) {
  console.log("Admin already exists");
} else {
  const hash = await bcrypt.hash("AdminPass123", 10);
  await User.create({ username: "admin", password: hash, role: "admin" });
  console.log("Admin user created: admin / AdminPass123");
}

process.exit(0);
