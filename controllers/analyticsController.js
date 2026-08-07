const { db } = require('../config/firebase');

// GET /student/analytics and /analytics
exports.getAnalytics = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    const resultsSnap = await db.collection('results').where('studentId', '==', userId).get();
    const results = resultsSnap.docs.map(d => {
        let data = d.data();
        data.id = d.id;
        return data;
    }).sort((a, b) => (b.submittedAt?._seconds||0) - (a.submittedAt?._seconds||0));
    
    const subjectStats = {};
    results.forEach(r => {
      const sub = r.subject || 'General';
      if (!subjectStats[sub]) subjectStats[sub] = [];
      subjectStats[sub].push(r.percentage || 0);
    });
    const subjects = Object.keys(subjectStats);
    const avgScores = subjects.map(s => Math.round(subjectStats[s].reduce((a,b)=>a+b,0)/subjectStats[s].length));
    
    const analyticsData = {
      subjects, avgScores,
      totalTests: results.length,
      avgScore: results.length ? Math.round(results.reduce((s,r)=>s+(r.percentage||0),0)/results.length) : 0,
      bestScore: results.length ? Math.max(...results.map(r=>r.percentage||0)) : 0,
      passRate: results.length ? Math.round(results.filter(r=>(r.percentage||0)>=40).length/results.length*100) : 0
    };
    
    res.render('student/analytics', { title: 'My Analytics - NCERT LMS', userDoc: req.userDoc, analyticsData, results: results.slice(0,20) });
  } catch (e) {
    res.render('student/analytics', { title: 'Analytics', userDoc: req.userDoc, analyticsData: { subjects:[], avgScores:[], totalTests:0, avgScore:0, bestScore:0, passRate:0 }, results: [] });
  }
};

// GET /teacher/analytics
exports.getTeacherAnalytics = async (req, res) => {
  const tid = req.userDoc.uid;
  try {
    const testsSnap = await db.collection('tests').where('createdBy', '==', tid).get();
    res.render('teacher/analytics', { title: 'Teaching Analytics', userDoc: req.userDoc, results: [], totalTests: testsSnap.size });
  } catch(e) {
    res.render('teacher/analytics', { title: 'Analytics', userDoc: req.userDoc, results: [], totalTests: 0 });
  }
};

// GET /admin/analytics
exports.getAdminAnalytics = async (req, res) => {
  try {
    const [uSnap, rSnap, cSnap] = await Promise.all([
        db.collection('users').get(), 
        db.collection('results').limit(100).get(), 
        db.collection('courses').get()
    ]);
    res.render('admin/analytics', { 
        title: 'Platform Analytics', 
        userDoc: req.userDoc, 
        totalUsers: uSnap.size, 
        totalResults: rSnap.size, 
        totalCourses: cSnap.size, 
        users: uSnap.docs.map(d=>d.data()) 
    });
  } catch(e) {
    res.render('admin/analytics', { title: 'Analytics', userDoc: req.userDoc, totalUsers:0, totalResults:0, totalCourses:0, users:[] });
  }
};
