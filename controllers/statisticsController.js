/**
 * Statistics Controller
 * Exposes JSON API endpoints to fetch metrics dynamically for Chart.js rendering.
 */

const analyticsService = require('../services/analyticsService');
const statisticsService = require('../services/statisticsService');

// Fetch student progress metrics JSON
exports.getStudentStatsJson = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const stats = await analyticsService.getStudentAnalytics(studentId);
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Fetch classroom aggregates JSON
exports.getClassStatsJson = async (req, res) => {
  const school = req.userDoc.school || 'Eco Academy';
  const className = req.userDoc.class || 'Default Class';
  try {
    const stats = await analyticsService.getTeacherAnalytics(school, className);
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
