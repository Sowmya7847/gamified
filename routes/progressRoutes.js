const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.get('/student/progress', authMiddleware, roleMiddleware(['student']), progressController.getStudentProgress);

module.exports = router;
