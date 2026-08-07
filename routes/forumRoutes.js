const express = require('express');
const router = express.Router();
const forumController = require('../controllers/forumController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const multer = require('multer');
const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB limit
});

// Protect all routes with authMiddleware
router.use(authMiddleware);

router.get('/forum', forumController.listPosts);
router.get('/forum/create', forumController.getCreateForm);
router.post('/forum/create', upload.single('attachment'), forumController.createPost);

router.get('/forum/bookmarks', forumController.bookmarks);
router.get('/forum/myposts', forumController.myPosts);
router.get('/forum/reports', roleMiddleware(['teacher', 'admin']), forumController.reportedPosts);

router.get('/forum/:id', forumController.showPost);
router.get('/forum/edit/:id', forumController.getEditForm);
router.post('/forum/edit/:id', forumController.editPost);
router.post('/forum/delete/:id', forumController.deletePost);

router.post('/forum/comment', forumController.addComment);
router.post('/forum/comment/delete', forumController.deleteComment);

router.post('/forum/like', forumController.toggleLike);
router.post('/forum/bookmark', forumController.toggleBookmark);
router.post('/forum/report', forumController.reportPost);

// Moderation Actions
router.post('/forum/pin', roleMiddleware(['teacher', 'admin']), forumController.pinPost);
router.post('/forum/lock', roleMiddleware(['teacher', 'admin']), forumController.lockPost);
router.post('/forum/feature', roleMiddleware(['teacher', 'admin']), forumController.featurePost);

module.exports = router;
