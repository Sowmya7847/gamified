const express = require('express');
const router = express.Router();
const multer = require('multer');
const teacherChallengeController = require('../controllers/teacherChallengeController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Configure Multer for memory buffers (up to 10MB per file)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

const challengeFileFields = upload.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'attachmentFile', maxCount: 1 }
]);

// Require authentication and teacher validation
router.use(authMiddleware);
router.use(roleMiddleware(['teacher']));

// Challenge CRUD
router.get('/challenge-list', teacherChallengeController.listChallenges);
router.get('/create-challenge', teacherChallengeController.getCreateChallenge);
router.post('/create-challenge', challengeFileFields, teacherChallengeController.postCreateChallenge);
router.get('/edit-challenge/:id', teacherChallengeController.getEditChallenge);
router.post('/edit-challenge/:id', challengeFileFields, teacherChallengeController.postEditChallenge);
router.post('/delete-challenge/:id', teacherChallengeController.deleteChallenge);
router.post('/publish-challenge/:id', teacherChallengeController.togglePublishChallenge);
router.post('/archive-challenge/:id', teacherChallengeController.toggleArchiveChallenge);
router.post('/duplicate-challenge/:id', teacherChallengeController.duplicateChallenge);

// Submissions Reviews
router.get('/review-submissions', teacherChallengeController.listSubmissions);
router.post('/review-submission/:id/approve', teacherChallengeController.approveSubmission);
router.post('/review-submission/:id/reject', teacherChallengeController.rejectSubmission);
router.post('/review-submission/:id/resubmit', teacherChallengeController.requestResubmission);

module.exports = router;
