const express = require('express');
const router = express.Router();

const homeRoutes = require('./homeRoutes');
const authRoutes = require('./authRoutes');
const profileRoutes = require('./profileRoutes');
const studentRoutes = require('./studentRoutes');
const teacherRoutes = require('./teacherRoutes');
const adminRoutes = require('./adminRoutes');

// Test module routers
const testRoutes = require('./testRoutes');
const teacherTestRoutes = require('./teacherTestRoutes');
const studentTestRoutes = require('./studentTestRoutes');

// Course module routers
const courseRoutes = require('./courseRoutes');

// Homework module routers
const homeworkRoutes = require('./homeworkRoutes');

// Live Classes module routers
const liveClassRoutes = require('./liveClassRoutes');
const liveQuizRoutes = require('./liveQuizRoutes');

// Notifications module routers
const notificationRoutes = require('./notificationRoutes');

// Search module routers
const searchRoutes = require('./searchRoutes');

// Gamification module routers
const gamificationRoutes = require('./gamificationRoutes');

// Certificates, Tracking & Reports module routers
const certificateRoutes = require('./certificateRoutes');
const reportRoutes = require('./reportRoutes');
const progressRoutes = require('./progressRoutes');
const eventRoutes = require('./eventRoutes');
const trackerRoutes = require('./trackerRoutes');
const challengeRoutes = require('./challengeRoutes');
const studentChallengeRoutes = require('./studentChallengeRoutes');
const teacherChallengeRoutes = require('./teacherChallengeRoutes');
const verificationRoutes = require('./verificationRoutes');

// Analytics & Insights module routers
const analyticsRoutes = require('./analyticsRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const statisticsRoutes = require('./statisticsRoutes');

// AI Learning Assistant module routers
const chatRoutes = require('./chatRoutes');
const recommendationRoutes = require('./recommendationRoutes');
const learningPathRoutes = require('./learningPathRoutes');
const aiRoutes = require('./aiRoutes');

// Forum & Collaboration module routers
const forumRoutes = require('./forumRoutes');


const whiteboardRoutes = require('./whiteboardRoutes');

// Mount authentication routes
router.use('/', authRoutes);

// Mount profile routes
router.use('/profile', profileRoutes);

// Mount settings routes
const settingsRoutes = require('./settingsRoutes');
router.use('/settings', settingsRoutes);

// Mount test module routes
router.use('/', testRoutes);
router.use('/teacher/test', teacherTestRoutes);
router.use('/student/test', studentTestRoutes);

// Mount whiteboard routes
router.use('/', whiteboardRoutes);

// Mount landing page routes
router.use('/', homeRoutes);

// Mount course module routes
router.use('/', courseRoutes);

// Mount homework module routes
router.use('/', homeworkRoutes);

// Mount live classes module routes
router.use('/', liveClassRoutes);
router.use('/', liveQuizRoutes);

// Mount notifications module routes
router.use('/', notificationRoutes);

// Mount search routes
router.use('/', searchRoutes);

// Mount gamification module routes
router.use('/', gamificationRoutes);

// Mount Certificates, Tracking & Reports module routes
router.use('/', certificateRoutes);
router.use('/', reportRoutes);
router.use('/', progressRoutes);
router.use('/', eventRoutes);
router.use('/', trackerRoutes);
router.use('/', challengeRoutes);
router.use('/student', studentChallengeRoutes);
router.use('/teacher', teacherChallengeRoutes);
router.use('/verification', verificationRoutes);

// Mount Analytics & Insights module routes
router.use('/', analyticsRoutes);
router.use('/', dashboardRoutes);
router.use('/', statisticsRoutes);

// Mount AI Learning Assistant module routes
router.use('/', chatRoutes);
router.use('/', recommendationRoutes);
router.use('/', learningPathRoutes);
router.use('/', aiRoutes);

// Mount Forum & Collaboration module routes
router.use('/', forumRoutes);

// Mount dashboard routes
router.use('/student', studentRoutes);
router.use('/teacher', teacherRoutes);
router.use('/admin', adminRoutes);

module.exports = router;

// Fallback generic CRUD and AI routes for Production Completion phase
const genericRouter = require('./genericCrudRouter');
router.use('/api', genericRouter);
