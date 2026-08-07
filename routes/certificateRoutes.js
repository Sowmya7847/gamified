const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificateController');
const verificationController = require('../controllers/verificationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// PUBLIC ROUTE - Anyone can verify certificates
router.get('/verify/:verificationCode', verificationController.verifyCertificate);

// Protected routes (require auth)
router.use(authMiddleware);

// Student routes
router.get('/certificates', roleMiddleware(['student']), certificateController.listCertificates);
router.get('/certificates/:id', roleMiddleware(['student']), certificateController.certificateDetails);
router.get('/certificates/download/:id', roleMiddleware(['student']), certificateController.downloadCertificate);

// Teacher manual issuance
router.get('/teacher/certificates', roleMiddleware(['teacher']), certificateController.teacherCertificateManager);
router.post('/certificates/generate', roleMiddleware(['teacher', 'admin']), certificateController.generateCertificate);

// Admin moderation
router.get('/admin/certificates', roleMiddleware(['admin']), certificateController.adminCertificateManager);
router.post('/certificates/revoke/:id', roleMiddleware(['admin']), certificateController.revokeCertificate);

module.exports = router;
