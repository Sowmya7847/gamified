const express = require('express');
const router = express.Router();
const teacherTestController = require('../controllers/teacherTestController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Require authentication and teacher role verification for all routes
router.use(authMiddleware);
router.use(roleMiddleware(['teacher']));

// Test CRUD management
router.get('/test-list', teacherTestController.listTests);
router.get('/create-test', teacherTestController.getCreateTest);
router.post('/create-test', teacherTestController.postCreateTest);
router.get('/edit-test/:id', teacherTestController.getEditTest);
router.post('/edit-test/:id', teacherTestController.postEditTest);
router.post('/delete-test/:id', teacherTestController.deleteTest);
router.post('/publish-test/:id', teacherTestController.togglePublishTest);
router.post('/duplicate-test/:id', teacherTestController.duplicateTest);

// Test Question assignment & creation
router.get('/questions/:id', teacherTestController.manageQuestions);
router.post('/questions/:id/add-new', teacherTestController.addNewQuestionToTest);
router.post('/questions/:id/add-from-bank', teacherTestController.addQuestionsFromBank);
router.post('/questions/:id/remove/:qId', teacherTestController.removeQuestionFromTest);
router.post('/questions/:id/edit/:qId', teacherTestController.editTestQuestion);

// Reusable Question Bank views & actions
router.get('/question-bank', teacherTestController.getQuestionBank);
router.post('/question-bank/create', teacherTestController.createBankQuestion);
router.post('/question-bank/edit/:qId', teacherTestController.editBankQuestion);
router.post('/question-bank/archive/:qId', teacherTestController.archiveBankQuestion);

module.exports = router;
