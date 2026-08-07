const express = require('express');
const router = express.Router();
const homeController = require('../controllers/homeController');

// Home page route
router.get('/', homeController.getHomePage);

// PWA Offline mode view fallback
router.get('/offline', (req, res) => {
  res.render('offline');
});

module.exports = router;
