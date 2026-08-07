const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// Student AI Tutor routes
router.get('/student/ai-quick-chat', roleMiddleware(['student']), aiController.getChatPage);
router.post('/student/ai/chat', roleMiddleware(['student']), aiController.postChat);
router.post('/student/ai/quick-chat', roleMiddleware(['student']), aiController.quickChat);

// Teacher AI tools portals
router.get('/teacher/test-generator', roleMiddleware(['teacher']), aiController.getAIToolsPage);
router.get('/api/ai/generate-questions', roleMiddleware(['teacher']), aiController.generateTest);

// Teacher lesson generator
router.get('/teacher/lesson-generator', roleMiddleware(['teacher']), aiController.getAIToolsPage);
router.post('/teacher/lesson-generator/generate', roleMiddleware(['teacher']), aiController.generateContent);

// Admin dashboard audits
router.get('/admin/ai-dashboard', roleMiddleware(['admin']), aiController.getAdminAIDashboard);

module.exports = router;
