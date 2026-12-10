import mongoose from "mongoose";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import Datastore from "nedb-promises";

let nedb = {};

export const connectDB = async () => {
  if (process.env.USE_MEMORY_DB === "true") {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const dbPath = path.join(__dirname, "../../data/nedb");
    fs.mkdirSync(dbPath, { recursive: true });
    
    const open = (name) => Datastore.create({ filename: path.join(dbPath, name + ".db"), autoload: true });
    
    nedb.users = await open("users");
    nedb.items = await open("items");
    nedb.feedback = await open("feedback");
    nedb.claims = await open("claims");
    nedb.events = await open("events");
    nedb.settings = await open("settings");
    nedb.lostreports = await open("lostreports"); // ADDED THIS
    
    await nedb.users.ensureIndex({ fieldName: "username", unique: true });
    console.log("NeDB connected:", dbPath);
    return nedb;
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");
  return mongoose.connection;
};

export const getDB = () => nedb;
export const disconnectDB = async () => {
  if (process.env.USE_MEMORY_DB !== "true") await mongoose.disconnect();
};