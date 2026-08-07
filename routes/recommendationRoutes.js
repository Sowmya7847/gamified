const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.get('/student/recommendations', authMiddleware, roleMiddleware(['student']), recommendationController.getRecommendationsPage);

module.exports = router;
