const express = require('express');
const router = express.Router();
const gamificationController = require('../controllers/gamificationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// General student routes (require authentication)
router.get('/leaderboard', authMiddleware, gamificationController.getLeaderboard);
router.get('/badges', authMiddleware, gamificationController.getBadges);
router.get('/achievements', authMiddleware, gamificationController.getAchievements);
router.get('/progress', authMiddleware, gamificationController.getProgress);
router.get('/student/xp-dashboard', authMiddleware, roleMiddleware(['student']), gamificationController.getXpDashboard);

// Teacher classroom access
router.get('/teacher/student-progress', authMiddleware, roleMiddleware(['teacher']), gamificationController.getTeacherStudentProgress);

// Admin platform metrics
router.get('/admin/platform-progress', authMiddleware, roleMiddleware(['admin']), gamificationController.getAdminPlatformProgress);

module.exports = router;
