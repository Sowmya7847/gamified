const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// Student Event feed and calendar
router.get('/events', eventController.listEvents);
router.get('/events/calendar', eventController.calendarView);
router.get('/events/:id', eventController.eventDetails);
router.post('/events/register/:id', eventController.registerEvent);
router.post('/events/feedback', eventController.submitFeedback);
router.get('/events/gallery/:id', eventController.eventGallery);

// Teacher classroom access
router.get('/teacher/events', roleMiddleware(['teacher']), eventController.teacherEventManager);
router.post('/events/create', roleMiddleware(['teacher', 'admin']), eventController.postCreateEvent);
router.post('/events/issue-certificates/:id', roleMiddleware(['teacher', 'admin']), eventController.postIssueCertificates);
router.get('/events/export/:id', roleMiddleware(['teacher', 'admin']), eventController.exportRegistrations);

// Admin dashboard audits
router.get('/admin/events', roleMiddleware(['admin']), eventController.adminEventManager);

module.exports = router;
