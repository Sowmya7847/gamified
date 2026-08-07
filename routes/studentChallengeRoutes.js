const express = require('express');
const router = express.Router();
const multer = require('multer');
const studentChallengeController = require('../controllers/studentChallengeController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Configure Multer to parse multiple uploads (up to 5 files, 10MB limit each)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

const studentEvidenceUpload = upload.array('evidenceFiles', 5);

// Require auth and student role verification
router.use(authMiddleware);
router.use(roleMiddleware(['student']));

// Challenges browsing & status checks
router.get('/challenge-list', studentChallengeController.getChallengeList);
router.get('/details/:id', studentChallengeController.getChallengeDetails);
router.post('/accept/:id', studentChallengeController.acceptChallenge);

// Submission steps (saves drafts, finalize submits, histories review)
router.get('/submit/:id', studentChallengeController.getSubmitForm);
router.post('/save-draft/:id', studentEvidenceUpload, studentChallengeController.saveDraftSubmission);
router.post('/submit/:id', studentEvidenceUpload, studentChallengeController.submitChallenge);
router.get('/submission-history', studentChallengeController.getSubmissionHistory);
router.get('/submission-details/:id', studentChallengeController.getSubmissionDetails);

module.exports = router;
