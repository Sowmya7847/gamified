const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', settingsController.getSettings);
router.post('/profile', settingsController.postProfileSettings);
router.post('/preferences', settingsController.postPreferences);
router.post('/notifications', settingsController.postNotifications);
router.post('/privacy', settingsController.postPrivacy);
router.post('/security', settingsController.postSecurity);

module.exports = router;
