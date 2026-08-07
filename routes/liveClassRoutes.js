const express = require('express');
const router = express.Router();
const liveClassController = require('../controllers/liveClassController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Apply authentication to all routes
router.use(authMiddleware);

// -------------------------------------------------
// Teacher routes
// -------------------------------------------------
router.get('/teacher/live-classes', roleMiddleware(['teacher']), liveClassController.listClasses);
router.get('/teacher/schedule-class', roleMiddleware(['teacher']), liveClassController.createClassForm);
router.post('/teacher/schedule-class', roleMiddleware(['teacher']), liveClassController.createClass);
router.get('/teacher/live-classroom/:classId', roleMiddleware(['teacher']), liveClassController.classDetails);
router.post('/teacher/live-classroom/:classId/start', roleMiddleware(['teacher']), liveClassController.startClass);
router.post('/teacher/live-classroom/:classId/end', roleMiddleware(['teacher']), liveClassController.endClass);

// -------------------------------------------------
// Student routes
// -------------------------------------------------
router.post('/student/live-classes/:classId/attend', roleMiddleware(['student']), liveClassController.joinClass);

module.exports = router;
