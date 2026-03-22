/**
 * Logs Routes – /api/logs
 * GET /          – Paginated logs with filters
 * GET /stats     – Aggregate stats for dashboard
 * GET /timeline  – Attacks per hour (last 24h)
 * DELETE /:id    – Delete a log entry
 */
const express = require("express");
const { protect } = require("../middleware/auth");
const Log = require("../models/Log");
const { healthCheck } = require("../services/mlService");

const router = express.Router();

// ── GET /api/logs ──────────────────────────────────────────────────────────
router.get("/", protect, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      ip,
      attackType,
      riskLevel,
      isAttack,
      from,
      to,
      search,
    } = req.query;

    // Build filter
    const filter = {};
    if (ip) filter.ip = new RegExp(ip, "i");
    if (attackType) filter.attackType = attackType;
    if (riskLevel) filter.riskLevel = riskLevel;
    if (isAttack !== undefined) filter.isAttack = isAttack === "true";
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }
    if (search) {
      filter.$or = [
        { url: new RegExp(search, "i") },
        { ip: new RegExp(search, "i") },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      Log.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Log.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/logs/stats ────────────────────────────────────────────────────
router.get("/stats", protect, async (req, res) => {
  try {
    const [summary, mlHealth] = await Promise.all([
      Log.getSummary(),
      healthCheck(),
    ]);

    // Top attacker IPs
    const topIps = await Log.aggregate([
      { $match: { isAttack: true } },
      { $group: { _id: "$ip", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    res.json({
      success: true,
      stats: {
        ...summary,
        topAttackerIps: topIps,
        mlService: mlHealth,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/logs/timeline ─────────────────────────────────────────────────
router.get("/timeline", protect, async (req, res) => {
  try {
    const hours = parseInt(req.query.hours || "24");
    const from = new Date(Date.now() - hours * 60 * 60 * 1000);

    const timeline = await Log.aggregate([
      { $match: { createdAt: { $gte: from } } },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
            day: { $dayOfMonth: "$createdAt" },
            hour: { $hour: "$createdAt" },
          },
          total: { $sum: 1 },
          attacks: { $sum: { $cond: ["$isAttack", 1, 0] } },
          safe: { $sum: { $cond: ["$isAttack", 0, 1] } },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1, "_id.hour": 1 } },
    ]);

    // Format timeline
    const formatted = timeline.map((t) => ({
      time: `${t._id.year}-${String(t._id.month).padStart(2,"0")}-${String(t._id.day).padStart(2,"0")} ${String(t._id.hour).padStart(2,"0")}:00`,
      total: t.total,
      attacks: t.attacks,
      safe: t.safe,
    }));

    res.json({ success: true, timeline: formatted });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── DELETE /api/logs/:id ───────────────────────────────────────────────────
router.delete("/:id", protect, async (req, res) => {
  try {
    await Log.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Log entry deleted" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
