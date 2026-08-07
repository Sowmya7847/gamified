const express = require('express');
const router = express.Router();
const homeworkController = require('../controllers/homeworkController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const multer = require('multer');

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

router.use(authMiddleware);

// Teacher routes - specific paths first (before dynamic :id)
router.get('/homework/manage', roleMiddleware(['teacher']), homeworkController.getManageHomework);
router.get('/homework/create', roleMiddleware(['teacher']), homeworkController.getCreateAssignment);
router.post('/homework/create', roleMiddleware(['teacher']), upload.single('attachment'), homeworkController.postCreateAssignment);
router.post('/homework/grade/:submissionId', roleMiddleware(['teacher']), homeworkController.postGradeSubmission);

// Student routes - specific paths first
router.get('/homework', roleMiddleware(['student']), homeworkController.getStudentHomework);

// Dynamic ID routes
router.get('/homework/:id/submit', roleMiddleware(['student']), homeworkController.getSubmitAssignment);
router.post('/homework/:id/submit', roleMiddleware(['student']), upload.single('file'), homeworkController.postSubmitAssignment);
router.get('/homework/:id/submissions', roleMiddleware(['teacher']), homeworkController.getAssignmentSubmissions);
router.post('/homework/:id/delete', roleMiddleware(['teacher']), homeworkController.postDeleteAssignment);

module.exports = router;
