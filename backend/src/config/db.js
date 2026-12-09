import mongoose from "mongoose";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import Datastore from "nedb-promises";

let nedb = {};

export const connectDB = async () => {
  if (process.env.USE_MEMORY_DB === "true") {
    // ---------- NeDB (local file) ----------
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const dbPath = path.join(__dirname, "../../data/nedb");
    fs.mkdirSync(dbPath, { recursive: true });

    nedb.users = await Datastore.create({ filename: path.join(dbPath, "users.db"), autoload: true });
    nedb.items = await Datastore.create({ filename: path.join(dbPath, "items.db"), autoload: true });
    nedb.feedback = await Datastore.create({ filename: path.join(dbPath, "feedback.db"), autoload: true });

    // Unique index on username
    await nedb.users.ensureIndex({ fieldName: "username", unique: true });

    console.log("NeDB (file) connected at", dbPath);
    return nedb;
  } else {
    // ---------- Real MongoDB ----------
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected:", process.env.MONGODB_URI);
    return mongoose.connection;
  }
};

export const getDB = () => nedb;
export const disconnectDB = async () => {
  if (process.env.USE_MEMORY_DB !== "true") await mongoose.disconnect();
};
