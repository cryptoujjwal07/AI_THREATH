/**
 * Request Log Model - Stores all analyzed requests and ML results
 */
const mongoose = require("mongoose");

const logSchema = new mongoose.Schema(
  {
    // Request info
    ip: { type: String, required: true, index: true },
    method: { type: String, required: true, uppercase: true },
    url: { type: String, required: true },
    userAgent: { type: String },
    headers: { type: mongoose.Schema.Types.Mixed },
    body: { type: String },

    // ML prediction
    isAttack: { type: Boolean, required: true, index: true },
    prediction: { type: Number, enum: [0, 1] },
    label: { type: String, enum: ["safe", "attack"] },
    confidence: { type: Number, min: 0, max: 1 },
    riskScore: { type: Number, min: 0, max: 100 },
    riskLevel: { type: String, enum: ["low", "medium", "high", "critical"] },
    attackType: {
      type: String,
      enum: ["safe", "sql_injection", "xss", "path_traversal", "command_injection", "unknown_attack"],
      index: true,
    },

    // Status
    action: { type: String, enum: ["allowed", "blocked"], default: "allowed" },
    alertSent: { type: Boolean, default: false },

    // Metadata
    processingTimeMs: { type: Number },
    mlServiceVersion: { type: String },
  },
  { timestamps: true }
);

// Compound indexes for common queries
logSchema.index({ createdAt: -1 });
logSchema.index({ isAttack: 1, createdAt: -1 });
logSchema.index({ ip: 1, createdAt: -1 });

// Static: get stats summary
logSchema.statics.getSummary = async function () {
  const [total, attacks, byType, byRisk] = await Promise.all([
    this.countDocuments(),
    this.countDocuments({ isAttack: true }),
    this.aggregate([
      { $group: { _id: "$attackType", count: { $sum: 1 } } }
    ]),
    this.aggregate([
      { $match: { isAttack: true } },
      { $group: { _id: "$riskLevel", count: { $sum: 1 } } }
    ]),
  ]);

  return { total, attacks, safe: total - attacks, byType, byRisk };
};

module.exports = mongoose.model("Log", logSchema);
