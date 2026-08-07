/**
 * Progress Controller
 * Handles compiling student statistics and rendering the progression view.
 */

const { db } = require('../config/firebase');
const progressService = require('../services/progressService');
const activityService = require('../services/activityService');

// Render student detailed progress view
exports.getStudentProgress = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const stats = await progressService.getStudentStats(studentId);
    const timeline = await activityService.getTimeline(studentId, 10);

    res.render('student/progress', {
      title: 'My Course Progress - EcoPlatform',
      userDoc: req.userDoc,
      stats,
      timeline
    });
  } catch (error) {
    console.error('Progress controller load error:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+progress+meters.');
  }
};
