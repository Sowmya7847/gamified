const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);
router.use(roleMiddleware(['student']));

router.get('/dashboard', studentController.getDashboard);
router.get('/study-plan', studentController.getStudyPlan);
router.post('/generate-study-plan', studentController.generateStudyPlan);
router.get('/progress', studentController.getProgress);
router.get('/analytics', studentController.getAnalytics);
router.get('/test-history', studentController.getTestHistory);

module.exports = router;
