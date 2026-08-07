/**
 * Dashboard Service
 * Provides quick snapshot aggregations for dashboard metric summaries.
 */

const { db } = require('../config/firebase');

/**
 * Fetch cached or aggregated statistics for student dashboard cards.
 */
const getStudentDashboardStats = async (studentId) => {
  const progressDoc = await db.collection('userProgress').doc(studentId).get();
  const achievementsDoc = await db.collection('achievements').doc(studentId).get();

  let progress = { totalXp: 0, level: 1, currentStreak: 0 };
  let achievements = { quizzesCount: 0, challengesCount: 0, badgesCount: 0 };

  if (progressDoc.exists) progress = progressDoc.data();
  if (achievementsDoc.exists) achievements = achievementsDoc.data();

  return {
    progress,
    achievements
  };
};

/**
 * Fetch cached or aggregated stats for classroom educator dashboards.
 */
const getTeacherDashboardStats = async (teacherId) => {
  const quizzesSnap = await db.collection('quizzes').where('createdBy', '==', teacherId).get();
  const challengesSnap = await db.collection('ecoChallenges').where('createdBy', '==', teacherId).get();

  return {
    quizzesCount: quizzesSnap.size,
    challengesCount: challengesSnap.size
  };
};

module.exports = {
  getStudentDashboardStats,
  getTeacherDashboardStats
};
