const express = require('express');
const router = express.Router();
const liveQuizController = require('../controllers/liveQuizController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// Teacher Routes
router.get('/teacher/live-quiz', roleMiddleware(['teacher']), liveQuizController.teacherDashboard);
router.post('/teacher/live-quiz/create', roleMiddleware(['teacher']), liveQuizController.createQuiz);
router.get('/teacher/live-quiz/:quizId/host', roleMiddleware(['teacher']), liveQuizController.hostQuiz);
router.post('/teacher/live-quiz/:quizId/next', roleMiddleware(['teacher']), liveQuizController.nextQuestion);
router.post('/teacher/live-quiz/:quizId/reveal', roleMiddleware(['teacher']), liveQuizController.revealResults);
router.post('/teacher/live-quiz/:quizId/end', roleMiddleware(['teacher']), liveQuizController.endQuiz);

// Student Routes
router.get('/student/live-quiz', roleMiddleware(['student']), liveQuizController.joinPage);
router.post('/student/live-quiz/join', roleMiddleware(['student']), liveQuizController.joinQuiz);
router.get('/student/live-quiz/:quizId/play', roleMiddleware(['student']), liveQuizController.playQuiz);
router.post('/student/live-quiz/:quizId/answer', roleMiddleware(['student']), liveQuizController.submitAnswer);

module.exports = router;
