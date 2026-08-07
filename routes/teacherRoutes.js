const express = require('express');
const router = express.Router();
const teacherController = require('../controllers/teacherController');
const aiController = require('../controllers/aiController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);
const liveClassController = require('../controllers/liveClassController');

// Live Classes routes under /teacher
router.get('/live-classes', liveClassController.listClasses);
router.get('/live-classes/create', roleMiddleware(['teacher']), liveClassController.createClassForm);
router.post('/live-classes/create', roleMiddleware(['teacher']), liveClassController.createClass);
router.get('/live-classes/:id', liveClassController.classDetails);
router.post('/live-classes/:id/attend', liveClassController.joinClass);
router.post('/live-classes/:id/start', roleMiddleware(['teacher']), liveClassController.startClass);
router.post('/live-classes/:id/end', roleMiddleware(['teacher']), liveClassController.endClass);

router.get('/dashboard', teacherController.getDashboard);
router.get('/ai-tools', aiController.getAIToolsPage);
router.post('/generate', aiController.generateContent);

module.exports = router;
