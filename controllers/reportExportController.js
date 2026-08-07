/**
 * Report Export Controller
 * Compiles performance records and streams Excel-compatible CSV files.
 */

const { db } = require('../config/firebase');
const analyticsService = require('../services/analyticsService');
const exportService = require('../services/exportService');

// Stream student performance CSV
exports.exportStudentCSV = async (req, res) => {
  const studentId = req.userDoc.uid;

  try {
    const stats = await analyticsService.getStudentAnalytics(studentId);

    const headers = ['Metric Indicator', 'Value Reached'];
    const rows = [
      ['Current Level Progress', `Level ${stats.level}`],
      ['Total Cumulative XP Points', `${stats.totalXp} XP`],
      ['Unlocked Badges Count', `${stats.badgesCount} Badges`],
      ['Earned Certificates Count', `${stats.certificatesCount} Certificates`],
      ['Completed Quizzes Count', `${stats.quizzesCompleted} Quizzes`],
      ['Average Quiz Score (%)', `${stats.averageQuizScore}%`],
      ['Highest Quiz Score (%)', `${stats.highestQuizScore}%`],
      ['Approved Challenges Count', `${stats.challengesCompleted} Challenges`],
      ['Streak Login Multiplier', `${stats.currentStreak} Days`],
      ['Overall Completion Rate (%)', `${stats.progressPercent}%`]
    ];

    const csvContent = exportService.convertToCSV(headers, rows);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="student_${studentId}_report.csv"`);
    res.send(csvContent);
  } catch (error) {
    console.error('Error exporting student CSV:', error);
    res.redirect('/student/analytics?error=Failed+to+generate+CSV+report.');
  }
};

// Stream classroom roster CSV for educators
exports.exportClassCSV = async (req, res) => {
  const school = req.userDoc.school || 'Eco Academy';
  const className = req.userDoc.class || 'Default Class';

  try {
    const stats = await analyticsService.getTeacherAnalytics(school, className);

    const headers = ['Full Name', 'Level', 'Total XP', 'Quiz Average (%)', 'Status'];
    const rows = stats.studentsList.map(s => [
      s.fullName,
      `Level ${s.level}`,
      `${s.totalXp} XP`,
      `${s.quizAverage}%`,
      s.status
    ]);

    const csvContent = exportService.convertToCSV(headers, rows);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="class_${className}_roster.csv"`);
    res.send(csvContent);
  } catch (error) {
    console.error('Error exporting classroom CSV:', error);
    res.redirect('/teacher/analytics?error=Failed+to+generate+roster+CSV.');
  }
};
