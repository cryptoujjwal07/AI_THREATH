/**
 * Auth Routes – /api/auth
 * POST /register  – Create account
 * POST /login     – Get JWT
 * GET  /me        – Get current user
 */
const express = require("express");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// ── POST /api/auth/register ────────────────────────────────────────────────
router.post(
  "/register",
  [
    body("username").trim().isLength({ min: 3 }).withMessage("Username must be ≥ 3 chars"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be ≥ 6 chars"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { username, email, password, alertEmail } = req.body;

      // Check duplicate
      const existing = await User.findOne({ $or: [{ email }, { username }] });
      if (existing) {
        return res.status(409).json({ success: false, error: "Username or email already in use" });
      }

      const user = await User.create({ username, email, password, alertEmail });
      const token = signToken(user._id);

      res.status(201).json({
        success: true,
        token,
        user: { id: user._id, username: user.username, email: user.email, role: user.role },
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// ── POST /api/auth/login ───────────────────────────────────────────────────
router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail(),
    body("password").notEmpty(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password } = req.body;
      const user = await User.findOne({ email }).select("+password");

      if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ success: false, error: "Invalid credentials" });
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });

      const token = signToken(user._id);

      res.json({
        success: true,
        token,
        user: { id: user._id, username: user.username, email: user.email, role: user.role },
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// ── GET /api/auth/me ───────────────────────────────────────────────────────
router.get("/me", protect, async (req, res) => {
  res.json({ success: true, user: req.user });
});

module.exports = router;
