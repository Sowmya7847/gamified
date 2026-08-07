const express = require('express');
const router = express.Router();
const reportExportController = require('../controllers/reportExportController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// Export CSV for student and teacher roles
router.get('/student/analytics/export', roleMiddleware(['student']), reportExportController.exportStudentCSV);
router.get('/teacher/analytics/export', roleMiddleware(['teacher']), reportExportController.exportClassCSV);

module.exports = router;
