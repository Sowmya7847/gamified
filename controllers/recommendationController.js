/**
 * Recommendation Controller
 * Pulls student recommendations profiles and maps them to EJS metrics panels.
 */

const recommendationService = require('../services/recommendationService');

// Get student personalized recommendations page
exports.getRecommendationsPage = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const recommendations = await recommendationService.getRecommendations(studentId);
    
    res.render('student/recommendations', {
      title: 'AI Study Recommendations - EcoPlatform',
      userDoc: req.userDoc,
      recommendations
    });
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+recommendations.');
  }
};
