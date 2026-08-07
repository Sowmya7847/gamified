/**
 * Analytics Service
 * Compiles aggregated statistics for students, teachers, and admins by querying
 * Firestore collections.
 */

const { db } = require('../config/firebase');

/**
 * Compile detailed statistics for a single student.
 * @param {string} studentId - Student UID.
 */
const getStudentAnalytics = async (studentId) => {
  if (!studentId) throw new Error('Student UID is required.');

  // 1. Fetch userProgress
  const progDoc = await db.collection('userProgress').doc(studentId).get();
  let progress = { totalXp: 0, level: 1, currentStreak: 0, highestStreak: 0 };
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

  // 3. Fetch Quiz scores & history
  const resultsSnap = await db.collection('quizResults')
    .where('studentId', '==', studentId)
    .get();
  
  const results = resultsSnap.docs.map(doc => doc.data());
  // Sort by date ascending for timeline
  results.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));

  let averageQuizScore = 0;
  let highestQuizScore = 0;
  if (results.length > 0) {
    const sum = results.reduce((acc, curr) => acc + curr.percentage, 0);
    averageQuizScore = Number((sum / results.length).toFixed(1));
    highestQuizScore = Math.max(...results.map(r => r.percentage));
  }

  const subsSnap = await db.collection('challengeSubmissions')
    .where('studentId', '==', studentId)
    .get();
  const submissions = subsSnap.docs.map(doc => doc.data());
  const approvedCount = submissions.length > 0
    ? submissions.filter(s => s.status === 'approved').length
    : (achievements.challengesCount || 0);
  const challengeSuccessRate = submissions.length > 0 
    ? Number(((approvedCount / submissions.length) * 100).toFixed(1)) 
    : (approvedCount > 0 ? 100 : 0);

  // 5. Fetch certificates
  const certsSnap = await db.collection('certificates')
    .where('studentId', '==', studentId)
    .get();
  const certificatesCount = certsSnap.size;

  // 6. Calculate total available assessments to find completion rate
  const quizzesSnap = await db.collection('quizzes').where('status', '==', 'published').get();
  const challengesSnap = await db.collection('ecoChallenges').where('status', '==', 'published').get();

  const totalQuizzes = quizzesSnap.size || 1;
  const totalChallenges = challengesSnap.size || 1;
  const totalItems = totalQuizzes + totalChallenges;
  const completedItems = results.length + approvedCount;
  const progressPercent = Math.min(100, Math.max(0, Math.floor((completedItems / totalItems) * 100)));

  return {
    level: progress.level,
    totalXp: progress.totalXp,
    currentStreak: progress.currentStreak,
    highestStreak: progress.highestStreak,
    badgesCount: achievements.badgesCount,
    certificatesCount,
    quizzesCompleted: results.length,
    averageQuizScore,
    highestQuizScore,
    challengesCompleted: approvedCount,
    challengeSuccessRate,
    progressPercent,
    quizHistory: results.map(r => ({
      quizId: r.quizId,
      percentage: r.percentage,
      date: new Date(r.submittedAt).toLocaleDateString()
    }))
  };
};

/**
 * Compile classroom analytics for educators.
 * @param {string} school - School name.
 * @param {string} className - Class designation.
 */
const getTeacherAnalytics = async (school, className) => {
  if (!school || !className) throw new Error('School and Class parameters are required.');

  // 1. Fetch student profiles in this class
  const rosterSnap = await db.collection('userProgress')
    .where('school', '==', school)
    .where('class', '==', className)
    .get();
  
  const students = rosterSnap.docs.map(doc => doc.data());
  const studentIds = students.map(s => s.userId);

  if (studentIds.length === 0) {
    return {
      totalStudents: 0,
      activeStudents: 0,
      inactiveStudents: 0,
      classCompletionRate: 0,
      averageQuizScore: 0,
      pendingReviewsCount: 0,
      studentsList: []
    };
  }

  // 2. Query Quiz attempts in class
  const resultsSnap = await db.collection('quizResults')
    .where('studentId', 'in', studentIds.slice(0, 30))
    .get();
  const results = resultsSnap.docs.map(doc => doc.data());

  let averageQuizScore = 0;
  if (results.length > 0) {
    const sum = results.reduce((acc, curr) => acc + curr.percentage, 0);
    averageQuizScore = Number((sum / results.length).toFixed(1));
  }

  // 3. Query challenge submissions in class
  const subsSnap = await db.collection('challengeSubmissions')
    .where('studentId', 'in', studentIds.slice(0, 30))
    .get();
  const submissions = subsSnap.docs.map(doc => doc.data());
  const pendingReviewsCount = submissions.filter(s => s.status === 'pending').length;

  // Calculate completion rates
  const totalQuizzesSnap = await db.collection('quizzes').where('status', '==', 'published').get();
  const totalChallengesSnap = await db.collection('ecoChallenges').where('status', '==', 'published').get();
  const totalPossible = (totalQuizzesSnap.size || 1) + (totalChallengesSnap.size || 1);

  let totalCompletes = 0;
  students.forEach(s => {
    const userQuizCount = results.filter(r => r.studentId === s.userId).length;
    const userChallCount = submissions.filter(sub => sub.studentId === s.userId && sub.status === 'approved').length;
    totalCompletes += ((userQuizCount + userChallCount) / totalPossible) * 100;
  });

  const classCompletionRate = Number((totalCompletes / students.length).toFixed(1));

  // Determine active vs inactive students (inactive = lastLoginDate older than 7 days)
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  let activeStudents = 0;
  let inactiveStudents = 0;
  students.forEach(s => {
    const lastLogin = s.lastLoginDate ? new Date(s.lastLoginDate.seconds * 1000) : null;
    if (lastLogin && lastLogin >= oneWeekAgo) {
      activeStudents++;
    } else {
      inactiveStudents++;
    }
  });

  return {
    totalStudents: students.length,
    activeStudents,
    inactiveStudents,
    classCompletionRate,
    averageQuizScore,
    pendingReviewsCount,
    studentsList: students.map(s => {
      const uQuizResults = results.filter(r => r.studentId === s.userId);
      const avg = uQuizResults.length > 0 ? Number((uQuizResults.reduce((acc, curr) => acc + curr.percentage, 0) / uQuizResults.length).toFixed(1)) : 0;
      return {
        userId: s.userId,
        fullName: s.fullName,
        level: s.level,
        totalXp: s.totalXp,
        quizAverage: avg,
        status: s.status || 'active'
      };
    })
  };
};

/**
 * Compile platform aggregates for administrators.
 */
const getAdminAnalytics = async () => {
  // 1. Compile User Counts
  const usersSnap = await db.collection('users').get();
  const allUsers = usersSnap.docs.map(doc => doc.data());
  
  const totalUsers = allUsers.length;
  const studentsCount = allUsers.filter(u => u.role === 'student').length;
  const teachersCount = allUsers.filter(u => u.role === 'teacher').length;
  const adminsCount = allUsers.filter(u => u.role === 'admin').length;

  // Extract unique schools
  const schools = [...new Set(allUsers.map(u => u.school).filter(Boolean))];

  // 2. Compile assets counts
  const quizzesSnap = await db.collection('quizzes').get();
  const challengesSnap = await db.collection('ecoChallenges').get();
  const certsSnap = await db.collection('certificates').get();

  // 3. Compile total XP
  const progressSnap = await db.collection('userProgress').get();
  const progresses = progressSnap.docs.map(doc => doc.data());
  const totalXpAwarded = progresses.reduce((acc, curr) => acc + (curr.totalXp || 0), 0);

  // Active metrics: find most active school, teacher, student
  let mostActiveSchool = 'None';
  let mostActiveTeacher = 'None';
  let mostActiveStudent = 'None';

  if (progresses.length > 0) {
    // School XP averages
    const schoolXps = {};
    progresses.forEach(p => {
      if (p.school) {
        schoolXps[p.school] = (schoolXps[p.school] || 0) + (p.totalXp || 0);
      }
    });

    let maxSchoolXp = 0;
    Object.entries(schoolXps).forEach(([sch, xp]) => {
      if (xp > maxSchoolXp) {
        maxSchoolXp = xp;
        mostActiveSchool = sch;
      }
    });

    // Top Student
    progresses.sort((a, b) => (b.totalXp || 0) - (a.totalXp || 0));
    if (progresses[0]) mostActiveStudent = progresses[0].fullName;
  }

  return {
    totalUsers,
    studentsCount,
    teachersCount,
    adminsCount,
    schoolsCount: schools.length,
    quizzesCount: quizzesSnap.size,
    challengesCount: challengesSnap.size,
    certificatesCount: certsSnap.size,
    totalXpAwarded,
    mostActiveSchool,
    mostActiveTeacher,
    mostActiveStudent
  };
};

module.exports = {
  getStudentAnalytics,
  getTeacherAnalytics,
  getAdminAnalytics
};
