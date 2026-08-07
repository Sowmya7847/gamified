const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');

// Public verification page lookup and direct validations
router.get('/verify/:id', verificationController.verifyCertificate);

module.exports = router;
