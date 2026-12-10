import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";

import authRoutes from "./routes/auth.js";
import itemRoutes from "./routes/items.js";
import feedbackRoutes from "./routes/feedback.js";
import analyticsRoutes from "./routes/analytics.js";
import userRoutes from "./routes/users.js";

dotenv.config();

const start = async () => {
  await connectDB();

  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan("dev"));

  const limiter = rateLimit({ windowMs: 60_000, max: 200, standardHeaders: true, legacyHeaders: false });
  const authLimiter = rateLimit({ windowMs: 60_000, max: 20 });
  app.use("/api", limiter);
  app.use("/api/auth", authLimiter);

  app.get("/api/health", (_req, res) => res.json({ ok: true, uptime: process.uptime(), version: "2.0.0" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/items", itemRoutes);
  app.use("/api/feedback", feedbackRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/users", userRoutes);

  app.use((req, res) => res.status(404).json({ msg: `No route for ${req.method} ${req.path}` }));
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  });

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on ${PORT}`));
};

start().catch((e) => {
  console.error("Failed to start:", e);
  process.exit(1);
});
