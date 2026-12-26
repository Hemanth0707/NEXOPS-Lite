const router = require("express").Router();
const User = require("../models/User");
const {
  hashPassword,
  verifyPassword,
  signToken,
} = require("../utils/auth");
const { requireAuth } = require("../middleware/auth");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const serializeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (trimmedName.length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters." });
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = hashPassword(password);
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: "Operator",
    });

    const token = signToken({
      sub: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    if (error && error.name === "ValidationError") {
      const details = Object.values(error.errors)
        .map((err) => err.message)
        .join(", ");
      return res.status(400).json({ error: details || "Check your registration details." });
    }
    console.error("Failed to register user:", error.message);
    return res.status(500).json({ error: "Could not create account." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!EMAIL_PATTERN.test(normalizedEmail) || typeof password !== "string" || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signToken({
      sub: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return res.status(200).json({
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    console.error("Failed to sign in:", error.message);
    return res.status(500).json({ error: "Could not sign in right now." });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.auth.sub);
    if (!user) {
      return res.status(401).json({ error: "Account not found." });
    }

    return res.status(200).json({ user: serializeUser(user) });
  } catch (error) {
    console.error("Failed to verify session:", error.message);
    return res.status(500).json({ error: "Could not verify session." });
  }
});

module.exports = router;
