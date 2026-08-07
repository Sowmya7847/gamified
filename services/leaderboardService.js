/**
 * Leaderboard Service
 * Computes Global, School, Class, Weekly, Monthly, and Yearly rankings.
 * Joins achievements and progress statistics in memory to bypass composite index constraints.
 */

const { db } = require('../config/firebase');

/**
 * Compile sorted leaderboard list based on scope and sorting constraints.
 * @param {string} [scope='global'] - global | school | class | weekly | monthly | yearly.
 * @param {string} [filterValue=''] - School name or class identifier.
 * @param {string} [sortBy='totalXp'] - totalXp | level | badges | challenges | quizzes.
 */
const getLeaderboard = async (scope = 'global', filterValue = '', sortBy = 'totalXp') => {
  try {
    // 1. Fetch user progress documents
    let progressSnap = await db.collection('userProgress').get();
    let progressDocs = progressSnap.docs.map(doc => doc.data());

    // 2. Fetch achievements to merge badges/quizzes counts
    let achSnap = await db.collection('achievements').get();
    const achMap = {};
    achSnap.docs.forEach(doc => {
      achMap[doc.id] = doc.data();
    });

    // Merge collections
    let students = progressDocs.map(p => {
      const ach = achMap[p.userId] || {};
      return {
        ...p,
        badgesCount: ach.badgesCount || 0,
        challengesCount: ach.challengesCount || 0,
        quizzesCount: ach.quizzesCount || 0,
        xpCount: ach.xpCount || p.totalXp // fallback
      };
    });

    // Apply school or class scope filters
    if (scope === 'school' && filterValue) {
      students = students.filter(s => s.school && s.school.toLowerCase() === filterValue.toLowerCase());
    } else if (scope === 'class' && filterValue) {
      // Expect filterValue in format: "SchoolName|ClassName"
      const [schoolName, className] = filterValue.split('|');
      students = students.filter(s => 
        s.school && s.school.toLowerCase() === schoolName.toLowerCase() &&
        s.class && s.class.toLowerCase() === className.toLowerCase()
      );
    }

    // Handle time-bounded weekly/monthly/yearly leaderboards
    if (['weekly', 'monthly', 'yearly'].includes(scope)) {
      let daysBack = 7;
      if (scope === 'monthly') daysBack = 30;
      if (scope === 'yearly') daysBack = 365;

      const timeLimit = new Date();
      timeLimit.setDate(timeLimit.getDate() - daysBack);

      // Fetch logs
      const logsSnap = await db.collection('activityLogs').get();
      const recentLogs = logsSnap.docs.map(doc => doc.data()).filter(log => {
        return new Date(log.timestamp) >= timeLimit;
      });

      // Aggregate XP per student
      const userXpSum = {};
      recentLogs.forEach(log => {
        if (log.pointsAwarded > 0) {
          userXpSum[log.userId] = (userXpSum[log.userId] || 0) + log.pointsAwarded;
        }
      });

      // Filter and map student records with bounded XP totals
      students = students.map(s => ({
        ...s,
        boundedXp: userXpSum[s.userId] || 0
      }));

      // Sort by bounded XP
      students.sort((a, b) => b.boundedXp - a.boundedXp);
    } else {
      // Sort standard listings
      if (sortBy === 'level') {
        students.sort((a, b) => b.level - a.level);
      } else if (sortBy === 'badges') {
        students.sort((a, b) => b.badgesCount - a.badgesCount);
      } else if (sortBy === 'challenges') {
        students.sort((a, b) => b.challengesCount - a.challengesCount);
      } else if (sortBy === 'quizzes') {
        students.sort((a, b) => b.quizzesCount - a.quizzesCount);
      } else {
        students.sort((a, b) => b.totalXp - a.totalXp);
      }
    }

    // Inject sequential Rank numbers
    return students.map((s, idx) => ({
      ...s,
      rank: idx + 1
    }));
  } catch (error) {
    console.error('Error compiling leaderboard:', error);
    return [];
  }
};

module.exports = {
  getLeaderboard
};
