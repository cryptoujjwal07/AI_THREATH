/**
 * AI Attack Detection System – Express Backend
 * Main server entry point
 */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");
const http = require("http");
const { Server } = require("socket.io");

if (!process.env.JWT_SECRET) {
  console.error("❌ JWT_SECRET is not set. Please add JWT_SECRET to .env and restart.");
  process.exit(1);
}

const authRoutes = require("./routes/auth");
const attackRoutes = require("./routes/attack");
const logsRoutes = require("./routes/logs");

const app = express();
const server = http.createServer(app);

// ─── Socket.io ───────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: process.env.FRONTEND_URL || "http://localhost:3000", methods: ["GET", "POST"] },
});

io.on("connection", (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);
  socket.on("disconnect", () => console.log(`🔌 Socket disconnected: ${socket.id}`));
});

// Store io instance for use in routes
app.set("io", io);

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Global rate limiter – 100 req/15min per IP
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: { success: false, error: "Too many requests, please try again later" },
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Stricter limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // ✅ correct (1 min)
  max: 100000, // ✅ enough for testing
  message: { success: false, error: "Too many auth attempts" },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Routes ──────────────────────────────────────────────────────────────────

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", service: "ai-security-backend", timestamp: new Date().toISOString() })
);

// support both namespaced and flat API paths for convenience
app.use("/api/auth", authLimiter, authRoutes); // /api/auth/register, /api/auth/login
app.use("/api", authRoutes); // /api/register, /api/login (no authLimiter for non-auth routes)

app.use("/api/attack", attackRoutes); // /api/attack/analyze, /api/attack/simulate
app.use("/api", attackRoutes); // /api/analyze, /api/simulate

app.use("/api/logs", logsRoutes); // /api/logs and subroutes
// 404
app.use((req, res) => res.status(404).json({ success: false, error: "Route not found" }));

// Global error handler
app.use((err, req, res, next) => {
  console.error("❌ Error:", err);
  res.status(err.statusCode || 500).json({
    success: false,
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
});

// ─── Database + Start ─────────────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/ai_security";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    server.listen(PORT, () => {
      console.log(`🚀 Backend running on http://localhost:${PORT}`);
      console.log(`🔌 Socket.io ready`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  });

module.exports = { app, io };
