const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const studentTestController = require('../controllers/studentTestController');

// Main list of published tests (Redirects to student test list if authenticated)
router.get('/tests', authMiddleware, studentTestController.getTestList);

module.exports = router;
