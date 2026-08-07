/**
 * Learning Path Controller
 * Compiles dynamic curriculum pathways and maps them to EJS views.
 */

const learningPathService = require('../services/learningPathService');

// Get study planner view
exports.getStudyPlanPage = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const roadmap = await learningPathService.getLearningPath(studentId);

    res.render('student/study-plan', {
      title: 'AI Study Roadmap - EcoPlatform',
      userDoc: req.userDoc,
      roadmap
    });
  } catch (error) {
    console.error('Error fetching learning path:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+study+planner.');
  }
};
