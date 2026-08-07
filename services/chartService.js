/**
 * Chart Service
 * Helper formatting utility. Prepares labels, data points, and colors
 * suitable for Chart.js rendering on client EJS canvases.
 */

/**
 * Format student quiz scores timeline dataset.
 * @param {Array} quizHistory - Array of quiz attempt history { quizId, percentage, date }.
 */
const formatStudentQuizScores = (quizHistory) => {
  return {
    labels: quizHistory.map(h => h.date),
    datasets: [{
      label: 'Quiz Scores (%)',
      data: quizHistory.map(h => h.percentage),
      borderColor: '#198754', // Bootstrap Green
      backgroundColor: 'rgba(25, 135, 84, 0.1)',
      borderWidth: 2.5,
      tension: 0.3,
      fill: true
    }]
  };
};

/**
 * Format class quiz distribution buckets for teacher radar/bar charts.
 * @param {Array} studentsList - Array of student roster progress stats.
 */
const formatClassXpDistribution = (studentsList) => {
  const brackets = {
    '0-100 XP': 0,
    '101-300 XP': 0,
    '301-500 XP': 0,
    '500+ XP': 0
  };

  studentsList.forEach(s => {
    const xp = s.totalXp || 0;
    if (xp <= 100) brackets['0-100 XP']++;
    else if (xp <= 300) brackets['101-300 XP']++;
    else if (xp <= 500) brackets['301-500 XP']++;
    else brackets['500+ XP']++;
  });

  return {
    labels: Object.keys(brackets),
    datasets: [{
      label: 'Student Count',
      data: Object.values(brackets),
      backgroundColor: [
        'rgba(25, 135, 84, 0.7)',
        'rgba(13, 110, 253, 0.7)',
        'rgba(255, 193, 7, 0.7)',
        'rgba(220, 53, 69, 0.7)'
      ],
      borderWidth: 1
    }]
  };
};

module.exports = {
  formatStudentQuizScores,
  formatClassXpDistribution
};
