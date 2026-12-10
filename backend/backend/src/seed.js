import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import { User } from "./models/index.js";

dotenv.config();
await connectDB();

const ensure = async (username, password, role) => {
  const exists = await User.findOne({ username });
  if (exists) {
    await User.update({ _id: exists._id }, { role, password: await bcrypt.hash(password, 10) });
  } else {
    await User.create({ username, password: await bcrypt.hash(password, 10), role, provider: "local" });
  }
  console.log(`✅ ${role.toUpperCase()}: ${username} / ${password}`);
};

await ensure("admin", "AdminPass123", "admin");
await ensure("staff", "StaffPass123", "staff");
process.exit(0);