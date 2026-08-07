const express = require('express');
const router = express.Router();
const statisticsController = require('../controllers/statisticsController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// JSON stats endpoints
router.get('/api/stats/student', roleMiddleware(['student']), statisticsController.getStudentStatsJson);
router.get('/api/stats/class', roleMiddleware(['teacher']), statisticsController.getClassStatsJson);

module.exports = router;
