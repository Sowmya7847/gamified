const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const multer = require('multer');
const upload = multer({
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB file limit
});

router.use(authMiddleware);

// POST /courses/:id/progress/:materialId  
router.post('/courses/:id/progress/:materialId', express.json(), courseController.saveVideoProgress);

// POST /courses/notes/:materialId
router.post('/courses/notes/:materialId', express.json(), courseController.saveNote);

// GET /courses/notes/:materialId
router.get('/courses/notes/:materialId', courseController.getNotes);

// Teacher course actions
router.get('/courses/create', roleMiddleware(['teacher']), courseController.getCreateCourse);
router.post('/courses/create', roleMiddleware(['teacher']), courseController.postCreateCourse);

// Shared course views
router.get('/courses', courseController.listCourses);

// GET /courses/:id/player/:materialId
router.get('/courses/:id/player/:materialId', courseController.getVideoPlayer);

// POST /courses/:id/enroll
router.post('/courses/:id/enroll', roleMiddleware(['student']), courseController.enrollCourse);

// POST /courses/:id/clone (teacher)
router.post('/courses/:id/clone', roleMiddleware(['teacher']), courseController.cloneCourse);

router.post('/courses/:id/add-material', roleMiddleware(['teacher']), upload.single('file'), courseController.postAddMaterial);
router.post('/courses/:id/toggle-status', roleMiddleware(['teacher']), courseController.toggleCourseStatus);
router.post('/courses/:id/delete', roleMiddleware(['teacher']), courseController.postDeleteCourse);

// dynamic catch-all route at the very end
router.get('/courses/:id', courseController.getCourseDetails);

module.exports = router;
