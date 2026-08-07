const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.get('/student/ai-chat', authMiddleware, roleMiddleware(['student']), chatController.getChatPage);
router.post('/student/ai-chat/message', authMiddleware, roleMiddleware(['student']), chatController.postMessage);
router.post('/student/ai-chat/clear', authMiddleware, roleMiddleware(['student']), chatController.postClearChat);

module.exports = router;
