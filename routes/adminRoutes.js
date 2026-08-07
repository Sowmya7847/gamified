const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const aiController = require('../controllers/aiController');
const notificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);
router.use(roleMiddleware(['admin']));

router.get('/dashboard', adminController.getDashboard);
router.post('/teachers/:uid/approve', adminController.approveTeacher);
router.post('/teachers/:uid/reject', adminController.rejectTeacher);
router.post('/teachers/:uid/suspend', adminController.suspendTeacher);
router.post('/teachers/:uid/activate', adminController.activateTeacher);
router.post('/teachers/:uid/reset-password', adminController.resetTeacherPassword);
router.get('/teachers/:uid/profile', adminController.viewTeacherProfile);
router.get('/users-list', adminController.getUsersList);
router.post('/delete-user/:uid', adminController.deleteUser);
router.get('/platform-progress', adminController.getPlatformProgress);
router.get('/ai-dashboard', aiController.getAdminAIDashboard);
router.get('/analytics', adminController.getAnalytics);
router.get('/certificate-manager', adminController.getCertificateManager);
router.get('/notifications', notificationController.getAdminNotifications);
router.post('/broadcast', notificationController.postBroadcastAnnouncement);

module.exports = router;
