const { db } = require('../config/firebase');
const studyPlanService = require('../services/studyPlanService');
const aiService = require('../services/aiService');

// GET /student/dashboard
exports.getDashboard = async (req, res) => {
  const userId = req.userDoc.uid;
  const userDoc = req.userDoc;
  try {
    // 1. Fetch published courses
    const coursesSnap = await db.collection('courses').where('status', '==', 'published').get();
    const allCourses = coursesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // 2. Fetch enrollments for the student
    const enrollmentsSnap = await db.collection('enrollments').where('studentId', '==', userId).get();
    const enrollments = enrollmentsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    
    // Create lookup for course details
    const courseLookup = {};
    allCourses.forEach(c => courseLookup[c.id] = c);
    
    // 3. Process dashboard sections dynamically based on real data
    const continueLearning = [];
    const completedCourses = [];
    const enrolledCourseIds = new Set();
    
    enrollments.forEach(enrollment => {
      enrolledCourseIds.add(enrollment.courseId);
      const courseData = courseLookup[enrollment.courseId];
      if (courseData) {
        const enriched = {
          ...enrollment,
          courseTitle: courseData.title,
          title: courseData.title,
          thumbnail: courseData.thumbnail,
          progress: enrollment.progressPercent || 0
        };
        if (enrollment.status === 'in_progress') {
          continueLearning.push(enriched);
        } else if (enrollment.status === 'completed') {
          completedCourses.push(enriched);
        }
      }
    });

    // Sort continueLearning by lastAccessedAt
    continueLearning.sort((a, b) => {
      const da = new Date(a.lastAccessedAt || 0).getTime();
      const dbDate = new Date(b.lastAccessedAt || 0).getTime();
      return dbDate - da;
    });

    const newCourses = allCourses.filter(c => !enrolledCourseIds.has(c.id)).slice(0, 6);

    // Other dashboard elements
    const [homeworkSnap, testsSnap, liveClassesSnap, resultsSnap] = await Promise.all([
      db.collection('assignments').where('status', '==', 'published').limit(5).get(),
      db.collection('tests').where('status', '==', 'published').limit(5).get(),
      db.collection('liveClasses').limit(5).get(),
      db.collection('results').where('studentId', '==', userId).limit(5).get()
    ]);

    const allAssignments = homeworkSnap.docs.map(d => d.data());
    const submittedSnap = await db.collection('submissions').where('studentId', '==', userId).get();
    const submittedIds = new Set(submittedSnap.docs.map(d => d.data().assignmentId));
    const pendingHomework = allAssignments.filter(a => !submittedIds.has(a.id)).slice(0, 5);
    
    const now = new Date();
    const upcomingTests = testsSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(t => {
      // Filter by class
      const userClassStr = String(userDoc.class || '10');
      if (t.targetClass && t.targetClass !== 'All' && String(t.targetClass) !== userClassStr) {
          return false;
      }
      if (!t.endDate) return true;
      return new Date(t.endDate._seconds ? t.endDate._seconds * 1000 : t.endDate) > now;
    }).slice(0, 5);
    
    const upcomingClasses = liveClassesSnap.docs.map(d => d.data()).filter(c => {
      const t = c.scheduledAt?._seconds ? c.scheduledAt._seconds * 1000 : new Date(c.scheduledAt || 0).getTime();
      return t > now.getTime();
    }).sort((a, b) => {
      const ta = a.scheduledAt?._seconds || 0;
      const tb = b.scheduledAt?._seconds || 0;
      return ta - tb;
    }).slice(0, 3);
    
    const recentResults = resultsSnap.docs.map(d => d.data()).sort((a, b) => {
      const ta = a.submittedAt?._seconds || 0;
      const tb = b.submittedAt?._seconds || 0;
      return tb - ta;
    }).slice(0, 5);

    const totalXP = userDoc.xp || 0;
    
    // Calculate Leaderboard Rank dynamically
    const allStudentsSnap = await db.collection('users').where('role', '==', 'student').get();
    let allStudents = allStudentsSnap.docs.map(d => d.data());
    allStudents.sort((a, b) => (b.xp || 0) - (a.xp || 0));
    let leaderboardRank = allStudents.findIndex(s => s.uid === userId) + 1;
    if (leaderboardRank === 0) leaderboardRank = '--'; // Fallback if user not found in the list

    let aiSuggestion = '';
    try {
      if (recentResults.length > 0) {
        const recommendations = await aiService.getRecommendations({
          weakTopics: [],
          recentResults: recentResults.slice(0, 3),
          class: userDoc.classId
        });
        aiSuggestion = recommendations.slice(0, 200); 
      }
    } catch (aiErr) {
      console.warn('AI suggestion failed (non-critical):', aiErr.message);
    }

    const announcementsSnap = await db.collection('notifications').where('broadcast', '==', true).limit(3).get();
    const announcements = announcementsSnap.docs.map(d => d.data()).sort((a, b) => {
      const ta = a.createdAt?._seconds || 0;
      const tb = b.createdAt?._seconds || 0;
      return tb - ta;
    });

    res.render('student/dashboard', {
      title: 'Student Dashboard - NCERT LMS',
      userDoc,
      allCourses,
      newCourses,
      completedCourses,
      continueLearning,
      enrolledCoursesCount: enrollments.length,
      pendingHomework,
      upcomingTests,
      upcomingClasses,
      recentResults,
      aiSuggestion,
      totalXP,
      leaderboardRank,
      announcements,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Student dashboard error:', error);
    res.render('student/dashboard', {
      title: 'Student Dashboard - NCERT LMS',
      userDoc,
      allCourses: [], newCourses: [], completedCourses: [], continueLearning: [], enrolledCoursesCount: 0,
      pendingHomework: [], upcomingTests: [], upcomingClasses: [],
      recentResults: [], aiSuggestion: '', totalXP: 0,
      leaderboardRank: 0, announcements: [],
      error: 'Some dashboard data could not be loaded.'
    });
  }
};

// GET /student/study-plan
exports.getStudyPlan = async (req, res) => {
  try {
    const plan = await studyPlanService.getStudyPlan(req.userDoc.uid);
    res.render('student/study-plan', {
      title: 'My Study Plan - NCERT LMS',
      userDoc: req.userDoc,
      plan
    });
  } catch (error) {
    res.render('student/study-plan', { title: 'Study Plan', userDoc: req.userDoc, plan: null });
  }
};

// POST /student/generate-study-plan
exports.generateStudyPlan = async (req, res) => {
  try {
    const plan = await studyPlanService.generateStudyPlan(req.userDoc.uid, req.userDoc);
    await studyPlanService.saveStudyPlan(req.userDoc.uid, plan);
    res.redirect('/student/study-plan?success=Study+plan+generated!');
  } catch (error) {
    res.redirect('/student/study-plan?error=' + encodeURIComponent(error.message));
  }
};

exports.getProgress = async (req, res) => {
  try {
    const resultsSnap = await db.collection('results').where('studentId', '==', req.userDoc.uid).get();
    const results = resultsSnap.docs.map(d => d.data());
    res.render('student/progress', {
      title: 'My Progress - NCERT LMS',
      userDoc: req.userDoc,
      results
    });
  } catch (error) {
    res.render('student/progress', { title: 'My Progress - NCERT LMS', userDoc: req.userDoc, results: [], error: 'Failed to load progress' });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const resultsSnap = await db.collection('results').where('studentId', '==', req.userDoc.uid).get();
    const results = resultsSnap.docs.map(d => d.data());
    res.render('student/analytics', {
      title: 'Analytics - NCERT LMS',
      userDoc: req.userDoc,
      results
    });
  } catch (error) {
    res.render('student/analytics', { title: 'Analytics - NCERT LMS', userDoc: req.userDoc, results: [], error: 'Failed to load analytics' });
  }
};

exports.getRecommendations = async (req, res) => {
  try {
    res.render('student/recommendations', {
      title: 'AI Recommendations - NCERT LMS',
      userDoc: req.userDoc
    });
  } catch (error) {
    res.render('student/recommendations', { title: 'AI Recommendations', userDoc: req.userDoc, error: 'Failed to load recommendations' });
  }
};

exports.getTestHistory = async (req, res) => {
  try {
    const resultsSnap = await db.collection('results').where('studentId', '==', req.userDoc.uid).get();
    const results = resultsSnap.docs.map(d => d.data()).sort((a, b) => {
      const ta = a.submittedAt?._seconds || 0;
      const tb = b.submittedAt?._seconds || 0;
      return tb - ta;
    });
    res.render('student/test-history', {
      title: 'Test History - NCERT LMS',
      userDoc: req.userDoc,
      results
    });
  } catch (error) {
    res.render('student/test-history', { title: 'Test History', userDoc: req.userDoc, results: [], error: 'Failed to load test history' });
  }
};
