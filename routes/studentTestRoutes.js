const express = require('express');
const router = express.Router();
const studentTestController = require('../controllers/studentTestController');
const resultController = require('../controllers/resultController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Require authentication and student role verification for all routes
router.use(authMiddleware);
router.use(roleMiddleware(['student']));

// Student navigation & attempts
router.get('/test-list', studentTestController.getTestList);
router.get('/details/:id', studentTestController.getTestDetails);
router.get('/attempt/:id', studentTestController.startOrResumeAttempt);
router.post('/save-progress', studentTestController.autosaveProgress);
router.post('/submit/:id', resultController.submitAttempt);
router.get('/result/:id', resultController.getResultSheet);
router.get('/test-history', studentTestController.getAttemptHistory);

module.exports = router;
