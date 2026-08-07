const express = require('express');
const router = express.Router();
const whiteboardController = require('../controllers/whiteboardController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const requireAuth = authMiddleware;
const requireTeacher = roleMiddleware(['teacher', 'admin']);

// TEACHER ROUTES
router.get(
  '/teacher/whiteboard',
  requireAuth,
  requireTeacher,
  whiteboardController.index
);

router.get(
  '/teacher/whiteboard/index',
  requireAuth,
  requireTeacher,
  whiteboardController.index
);

router.post(
  '/teacher/whiteboard/create',
  requireAuth,
  requireTeacher,
  whiteboardController.create
);

router.get('/teacher/whiteboard/:boardId', requireAuth, requireTeacher, whiteboardController.getTeacherBoard);
router.post('/teacher/whiteboard/:boardId/save', requireAuth, requireTeacher, whiteboardController.postSaveBoard);
router.post('/teacher/whiteboard/:boardId/rename', requireAuth, requireTeacher, whiteboardController.postRenameBoard);
router.post('/teacher/whiteboard/:boardId/clear', requireAuth, requireTeacher, whiteboardController.postClearBoard);
router.post('/teacher/whiteboard/:boardId/delete', requireAuth, requireTeacher, whiteboardController.postDeleteBoard);

// STUDENT ROUTES
router.get('/student/whiteboard/:boardId', requireAuth, roleMiddleware(['student']), whiteboardController.getStudentBoard);

module.exports = router;
