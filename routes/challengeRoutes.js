const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const studentChallengeController = require('../controllers/studentChallengeController');

// Shared route redirecting to student's list if logged in
router.get('/challenges', authMiddleware, studentChallengeController.getChallengeList);

module.exports = router;
