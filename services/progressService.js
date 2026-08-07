/**
 * Progress Service
 * Computes individual student progress parameters, average quiz scores, and class averages.
 */

const { db } = require('../config/firebase');

/**
 * Compile student progression stats.
 * @param {string} studentId - Student UID.
 */
const getStudentStats = async (studentId) => {
  if (!studentId) throw new Error('Student ID is required.');

  // 1. Fetch userProgress
  const progDoc = await db.collection('userProgress').doc(studentId).get();
  let progress = { totalXp: 0, level: 1, currentStreak: 0 };
  if (progDoc.exists) progress = progDoc.data();

  // 2. Fetch achievements
  const achDoc = await db.collection('achievements').doc(studentId).get();
  let achievements = {
    lessonsCount: 0,
    quizzesCount: 0,
    challengesCount: 0,
    badgesCount: 0,
    xpCount: 0
  };
  if (achDoc.exists) achievements = achDoc.data();

  // 3. Fetch Quiz scores average
  const resultsSnap = await db.collection('quizResults')
    .where('studentId', '==', studentId)
    .get();
  
  const results = resultsSnap.docs.map(doc => doc.data());
  let averageQuizScore = 0;
  if (results.length > 0) {
    const sum = results.reduce((acc, curr) => acc + curr.percentage, 0);
    averageQuizScore = Number((sum / results.length).toFixed(1));
  }

  // 4. Calculate available counts to determine completion %
  const totalQuizzesSnap = await db.collection('quizzes').where('status', '==', 'published').get();
  const totalChallengesSnap = await db.collection('ecoChallenges').where('status', '==', 'published').get();
  
  const totalQuizzes = totalQuizzesSnap.size || 1;
  const totalChallenges = totalChallengesSnap.size || 1;

  const completedQuizzes = results.length;
  const completedChallenges = achievements.challengesCount || 0;

  const totalPossibleItems = totalQuizzes + totalChallenges;
  const totalCompletedItems = completedQuizzes + completedChallenges;
  const progressPercent = Math.min(100, Math.max(0, Math.floor((totalCompletedItems / totalPossibleItems) * 100)));

  return {
    level: progress.level,
    totalXp: progress.totalXp,
    currentStreak: progress.currentStreak,
    badgesCount: achievements.badgesCount,
    quizzesCount: completedQuizzes,
    challengesCount: completedChallenges,
    averageQuizScore,
    progressPercent
  };
};

/**
 * Fetch performance aggregates for a teacher's class roster.
 * @param {string} school - School name.
 * @param {string} className - Class identifier.
 */
const getClassProgress = async (school, className) => {
  try {
    // 1. Fetch student profiles in this class
    const rosterSnap = await db.collection('userProgress')
      .where('school', '==', school)
      .where('class', '==', className)
      .get();
    
    const students = rosterSnap.docs.map(doc => doc.data());
    const studentIds = students.map(s => s.userId);

    let averageQuizScore = 0;
    let avgCompletionRate = 0;
    let certificatesIssued = 0;

    if (studentIds.length > 0) {
      // 2. Fetch Quiz averages
      const resultsSnap = await db.collection('quizResults')
        .where('studentId', 'in', studentIds.slice(0, 30))
        .get();
      const results = resultsSnap.docs.map(doc => doc.data());

      if (results.length > 0) {
        const sum = results.reduce((acc, curr) => acc + curr.percentage, 0);
        averageQuizScore = Number((sum / results.length).toFixed(1));
      }

      // 3. Fetch Achievements to estimate completion
      const achSnap = await db.collection('achievements')
        .where('userId', 'in', studentIds.slice(0, 30))
        .get();
      const achievements = achSnap.docs.map(doc => doc.data());

      const totalQuizzesSnap = await db.collection('quizzes').where('status', '==', 'published').get();
      const totalChallengesSnap = await db.collection('ecoChallenges').where('status', '==', 'published').get();
      const totalPossible = (totalQuizzesSnap.size || 1) + (totalChallengesSnap.size || 1);

      let sumPercents = 0;
      achievements.forEach(ach => {
        const completed = (ach.quizzesCount || 0) + (ach.challengesCount || 0);
        sumPercents += (completed / totalPossible) * 100;
      });

      avgCompletionRate = Number((sumPercents / studentIds.length).toFixed(1));

      // 4. Fetch certificates count
      const certsSnap = await db.collection('certificates')
        .where('studentId', 'in', studentIds.slice(0, 30))
        .get();
      certificatesIssued = certsSnap.size;
    }

    return {
      averageQuizScore,
      avgCompletionRate,
      certificatesIssued,
      studentsCount: studentIds.length
    };
  } catch (error) {
    console.error('Error fetching class progress:', error);
    return { averageQuizScore: 0, avgCompletionRate: 0, certificatesIssued: 0, studentsCount: 0 };
  }
};

module.exports = {
  getStudentStats,
  getClassProgress
};
