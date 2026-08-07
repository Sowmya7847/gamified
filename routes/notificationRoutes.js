const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// All users
router.get('/notifications', notificationController.getNotifications);
// JSON API for navbar badge
router.get('/api/notifications', notificationController.getNotificationsJson);
router.post('/notifications/:notificationId/read', notificationController.markRead);
router.post('/notifications/read-all', notificationController.markAllRead);
router.post('/notifications/:notificationId/delete', notificationController.deleteNotification);

// Admin only
router.get('/admin/notifications', roleMiddleware(['admin']), notificationController.getAdminNotifications);
router.post('/admin/notifications/broadcast', roleMiddleware(['admin']), notificationController.postBroadcastAnnouncement);

module.exports = router;
