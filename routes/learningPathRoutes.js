const express = require('express');
const router = express.Router();
const learningPathController = require('../controllers/learningPathController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.get('/student/study-plan', authMiddleware, roleMiddleware(['student']), learningPathController.getStudyPlanPage);

module.exports = router;
