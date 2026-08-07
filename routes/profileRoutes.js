const express = require('express');
const router = express.Router();
const multer = require('multer');
const profileController = require('../controllers/profileController');
const authMiddleware = require('../middleware/authMiddleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

const profileUploads = upload.fields([
  { name: 'coverImage', maxCount: 1 }
]);

const avatarUpload = upload.fields([
  { name: 'avatar', maxCount: 1 }
]);

// Require authentication for all profile settings
router.use(authMiddleware);

router.get('/', profileController.getProfile);
router.post('/update', profileUploads, profileController.postUpdateProfile);
router.post('/update-credentials', profileController.postUpdateCredentials);

// Avatar endpoints
router.post('/avatar/preset', profileController.postAvatarPreset);
router.post('/avatar/upload', avatarUpload, profileController.postAvatarUpload);
router.post('/avatar/remove', profileController.postAvatarRemove);

module.exports = router;
