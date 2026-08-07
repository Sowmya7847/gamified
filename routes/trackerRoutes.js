const express = require('express');
const router = express.Router();
const trackerController = require('../controllers/trackerController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// Student sustainability metrics
router.get('/tracker', trackerController.getTracker);
router.get('/tracker/log', trackerController.dailyLogView);
router.post('/tracker/log', trackerController.postLogEcoActivity);
router.get('/tracker/carbon-calculator', trackerController.carbonCalculatorView);
router.get('/tracker/goals', trackerController.goalsView);
router.post('/tracker/goals/create', trackerController.postCreateGoal);
router.get('/tracker/reports', trackerController.reportsView);

// School aggregation dashboard
router.get('/tracker/institution', trackerController.institutionDashboardView);

module.exports = router;
