import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { dbService } from '../js/dbService.js';

dotenv.config();

const router = express.Router();

// ─── Config ───────────────────────────────────────────────
const JWT_SECRET = process.env.JWT_SECRET || 'skillswap_dev_secret';
const JWT_EXPIRES_IN = '7d';

// Allowed email domains – pull from .env or use hardcoded defaults
const ALLOWED_DOMAINS = (process.env.ALLOWED_DOMAINS || 'acropolis.in,aitr.edu.in')
  .split(',')
  .map(d => d.trim().toLowerCase());

// ─── Helpers ──────────────────────────────────────────────
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

const isEmailDomainAllowed = (email) => {
  const domain = email.split('@')[1]?.toLowerCase();
  return ALLOWED_DOMAINS.includes(domain);
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isValidPassword = (password) => password && password.length >= 6;

// Middleware: Verify JWT token
export const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated. Please log in.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token expired or invalid. Please log in again.' });
  }
};

// ─── POST /api/auth/signup ─────────────────────────────────
router.post('/signup', async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  // ── Field presence validation
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Full name must be at least 2 characters.';
  if (!email) errors.email = 'Email address is required.';
  if (!password) errors.password = 'Password is required.';
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  // ── Format validation
  if (!isValidEmail(email)) {
    return res.status(400).json({ errors: { email: 'Please enter a valid email address.' } });
  }

  // ── Domain whitelist validation (strict)
  if (!isEmailDomainAllowed(email)) {
    const domainList = ALLOWED_DOMAINS.map(d => `@${d}`).join(', ');
    return res.status(400).json({
      errors: {
        email: `Only institutional emails are allowed. Accepted domains: ${domainList}`
      }
    });
  }

  // ── Password strength validation
  if (!isValidPassword(password)) {
    return res.status(400).json({ errors: { password: 'Password must be at least 6 characters long.' } });
  }

  if (password.length > 72) {
    return res.status(400).json({ errors: { password: 'Password cannot exceed 72 characters.' } });
  }

  // ── Password match check
  if (password !== confirmPassword) {
    return res.status(400).json({ errors: { confirmPassword: 'Passwords do not match.' } });
  }

  try {
    // ── Duplicate email check
    const usesMongo = mongoose.connection.readyState === 1;
    let existingUser;
    if (usesMongo) {
      existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    } else {
      existingUser = await dbService.getUserByEmail(email.toLowerCase().trim());
    }

    if (existingUser) {
      return res.status(409).json({ errors: { email: 'An account with this email already exists. Please log in instead.' } });
    }

    // ── Create new user
    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      isProfileComplete: false,
    });

    await newUser.save();

    const token = generateToken(newUser._id.toString());

    // Strip password from response
    const userPayload = {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      isProfileComplete: false,
      points: 0,
      level: 1,
      rank: 'Recruit',
      badge: 'None',
      teaches: [],
      learns: [],
    };

    return res.status(201).json({
      message: 'Account created successfully! Welcome to SkillSwap.',
      token,
      user: userPayload,
    });
  } catch (error) {
    console.error('Signup error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ errors: { email: 'Email already registered.' } });
    }
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// ─── POST /api/auth/login ──────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  // ── Field presence
  const errors = {};
  if (!email) errors.email = 'Email address is required.';
  if (!password) errors.password = 'Password is required.';
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  // ── Format validation
  if (!isValidEmail(email)) {
    return res.status(400).json({ errors: { email: 'Please enter a valid email address.' } });
  }

  // ── Domain check
  if (!isEmailDomainAllowed(email)) {
    const domainList = ALLOWED_DOMAINS.map(d => `@${d}`).join(', ');
    return res.status(400).json({
      errors: {
        email: `Only institutional emails are allowed. Accepted domains: ${domainList}`
      }
    });
  }

  try {
    // Include password field explicitly (it has select:false)
    const usesMongo = mongoose.connection.readyState === 1;
    let user;

    if (usesMongo) {
      user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    }

    if (!user) {
      // Avoid timing attacks: always run comparison even if user not found
      await bcrypt.compare(password, '$2a$12$invalidhashforcomparison12345678901234567890123456');
      return res.status(401).json({ errors: { email: 'No account found with this email. Please sign up first.' } });
    }

    // ── Password comparison
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ errors: { password: 'Incorrect password. Please try again.' } });
    }

    const token = generateToken(user._id.toString());

    const userPayload = {
      _id: user._id,
      name: user.name,
      email: user.email,
      isProfileComplete: user.isProfileComplete,
      bio: user.bio,
      teaches: user.teaches,
      learns: user.learns,
      experienceLevel: user.experienceLevel,
      badge: user.badge,
      points: user.points,
      level: user.level,
      rank: user.rank,
      availability: user.availability,
      avatar: user.avatar,
    };

    return res.json({
      message: `Welcome back, ${user.name}!`,
      token,
      user: userPayload,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// ─── GET /api/auth/me ─ Verify token & return current user
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// ─── GET /api/auth/domains ─ Return allowed domains to frontend
router.get('/domains', (req, res) => {
  res.json({ allowedDomains: ALLOWED_DOMAINS });
});

export default router;
