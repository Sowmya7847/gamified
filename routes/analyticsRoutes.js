const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Student Analytics routes
router.get('/student/analytics', authMiddleware, roleMiddleware(['student']), analyticsController.getAnalytics);

// Teacher Analytics routes
router.get('/teacher/analytics', authMiddleware, roleMiddleware(['teacher']), analyticsController.getTeacherAnalytics);

// Admin Analytics routes
router.get('/admin/analytics', authMiddleware, roleMiddleware(['admin']), analyticsController.getAdminAnalytics);

// Optional root alias for student analytics
router.get('/analytics', authMiddleware, roleMiddleware(['student']), analyticsController.getAnalytics);

module.exports = router;
