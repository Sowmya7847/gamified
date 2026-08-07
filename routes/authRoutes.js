const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const rateLimit = require('express-rate-limit');

// Rate limiting for auth actions
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, error: 'Too many attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── PAGE ROUTES ────────────────────────────────────────────────────────
router.get('/login', authController.loginPage);
router.get('/register', authController.registerPage);
router.get('/forgot-password', authController.forgotPasswordPage);

// ─── API ROUTES ─────────────────────────────────────────────────────────
router.post('/auth/session', authRateLimiter, authController.sessionLogin);
router.post('/auth/logout', authController.logout);
// NOTE: No GET /logout — logout must be POST to avoid CSRF and accidental pre-fetching
router.post('/auth/forgot-password', authRateLimiter, authController.forgotPassword);

// ─── Firebase client config endpoint (needed by whiteboard module) ───────
router.get('/auth/firebase-config', (req, res) => {
  res.json({
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    databaseURL: process.env.FIREBASE_DATABASE_URL
  });
});

module.exports = router;
