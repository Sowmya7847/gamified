const { db } = require('../config/firebase');

exports.getDashboard = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    const [coursesSnap, testSnap, liveClassesSnap, submissionsSnap] = await Promise.all([
      db.collection('courses').where('teacherId', '==', userId).get(),
      db.collection('tests').where('createdBy', '==', userId).get(),
      db.collection('liveClasses').where('createdBy', '==', userId).limit(5).get(),
      db.collection('submissions').where('status', '==', 'pending').limit(10).get()
    ]);
    
    const myCourses = coursesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const courseIds = myCourses.map(c => c.id);

    // Fetch analytics for teacher's courses from LIVE enrollments
    let studentsCount = 0;
    let studentsCompleted = 0;
    let totalProgressPercent = 0;
    let totalEnrollments = 0;

    if (courseIds.length > 0) {
      // Chunk courseIds into arrays of 10 for 'in' queries
      const chunks = [];
      for (let i = 0; i < courseIds.length; i += 10) {
        chunks.push(courseIds.slice(i, i + 10));
      }
      
      const enrollments = [];
      for (const chunk of chunks) {
        const enrSnap = await db.collection('enrollments').where('courseId', 'in', chunk).get();
        enrSnap.forEach(d => enrollments.push(d.data()));
      }

      totalEnrollments = enrollments.length;
      
      // We will count unique students (distinct studentId)
      const uniqueStudents = new Set();
      enrollments.forEach(e => {
        uniqueStudents.add(e.studentId);
        totalProgressPercent += (e.progressPercent || 0);
        if (e.status === 'completed') {
          studentsCompleted++;
        }
      });
      studentsCount = uniqueStudents.size;
    }

    const averageProgress = totalEnrollments > 0 ? Math.round(totalProgressPercent / totalEnrollments) : 0;

    const sortedCourses = myCourses.sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return tb - ta;
    }).slice(0, 6);
    
    const totalTests = testSnap.size;
    
    const now = new Date();
    const upcomingClasses = liveClassesSnap.docs.map(d => d.data()).filter(c => {
      const t = c.scheduledAt?._seconds ? c.scheduledAt._seconds * 1000 : new Date(c.scheduledAt || 0).getTime();
      return t > now.getTime();
    }).sort((a, b) => (a.scheduledAt?._seconds || 0) - (b.scheduledAt?._seconds || 0)).slice(0, 3);
    
    const myAssignmentIds = new Set();
    const assignmentsSnap = await db.collection('assignments').where('createdBy', '==', userId).get();
    assignmentsSnap.docs.forEach(d => myAssignmentIds.add(d.id));
    
    const pendingSubmissions = submissionsSnap.docs.map(d => d.data())
      .filter(s => myAssignmentIds.has(s.assignmentId)).length;
    
    // Aggregate test scores and submission rates from real data
    const myTestIds = testSnap.docs.map(d => d.id);
    let testScores = [];
    if (myTestIds.length > 0) {
      const resultsSnap = await db.collection('results').where('testId', 'in', myTestIds.slice(0, 10)).get();
      testScores = resultsSnap.docs.map(d => d.data().percentage || 0);
    }
    
    let analyticsData = { 
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 
      testScores: testScores.length > 0 ? testScores : [0, 0, 0, 0, 0, 0, 0], 
      submissionRates: [0, 0, 0, 0, 0, 0, 0] // Requires more complex aggregation
    };

    res.render('teacher/dashboard', {
      title: 'Teacher Dashboard - NCERT LMS',
      userDoc: req.userDoc,
      myCourses: sortedCourses,
      upcomingClasses,
      pendingSubmissions,
      studentsCount,
      studentsCompleted,
      averageProgress,
      totalCourses: myCourses.length,
      publishedCourses: myCourses.filter(c => c.status === 'published').length,
      draftCourses: myCourses.filter(c => c.status === 'draft').length,
      totalTests,
      recentActivity: [],
      analyticsData,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Teacher dashboard error:', error);
    res.render('teacher/dashboard', {
      title: 'Teacher Dashboard - NCERT LMS',
      userDoc: req.userDoc,
      myCourses: [], upcomingClasses: [], pendingSubmissions: 0,
      studentsCount: 0, studentsCompleted: 0, averageProgress: 0,
      totalCourses: 0, publishedCourses: 0, draftCourses: 0,
      totalTests: 0, recentActivity: [], analyticsData: {},
      error: 'Dashboard data could not be fully loaded.'
    });
  }
};
