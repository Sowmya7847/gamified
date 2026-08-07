const { db } = require('../config/firebase');

// GET /search?q=query
exports.search = async (req, res) => {
  const query = (req.query.q || '').trim().toLowerCase();
  if (!query || query.length < 2) {
    return res.render('search', {
      title: 'Search - NCERT LMS',
      userDoc: req.userDoc,
      query: '',
      results: { courses: [], teachers: [], students: [], tests: [], discussions: [] },
      totalCount: 0
    });
  }
  
  try {
    // Fetch all collections and filter client-side (no Firestore composite index needed)
    const [coursesSnap, usersSnap, testsSnap, postsSnap] = await Promise.all([
      db.collection('courses').where('status', '==', 'published').get(),
      db.collection('users').get(),
      db.collection('tests').where('status', '==', 'published').get(),
      db.collection('forumPosts').limit(100).get()
    ]);
    
    const q = query;
    const courses = coursesSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(c => (c.title || '').toLowerCase().includes(q) || (c.subject || '').toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q));
    
    const allUsers = usersSnap.docs.map(d => ({ uid: d.id, ...d.data() }));
    const teachers = allUsers.filter(u => u.role === 'teacher' && u.status === 'active' &&
      ((u.fullName || '').toLowerCase().includes(q) || (u.subjects || '').toLowerCase().includes(q)));
    
    const students = req.userDoc && req.userDoc.role === 'admin' 
      ? allUsers.filter(u => u.role === 'student' && ((u.fullName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)))
      : [];
    
    const tests = testsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(t => (t.title || '').toLowerCase().includes(q) || (t.subject || '').toLowerCase().includes(q));
    
    const discussions = postsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(p => (p.title || '').toLowerCase().includes(q) || (p.content || '').toLowerCase().includes(q));
    
    const results = { 
      courses: courses.slice(0, 5), 
      teachers: teachers.slice(0, 5), 
      students: students.slice(0, 5), 
      tests: tests.slice(0, 5), 
      discussions: discussions.slice(0, 5) 
    };
    const totalCount = courses.length + teachers.length + students.length + tests.length + discussions.length;
    
    res.render('search', {
      title: `Search: ${query} - NCERT LMS`,
      userDoc: req.userDoc,
      query,
      results,
      totalCount
    });
  } catch (error) {
    console.error('Search error:', error);
    res.render('search', { 
      title: 'Search - NCERT LMS', 
      userDoc: req.userDoc, 
      query, 
      results: { courses: [], teachers: [], students: [], tests: [], discussions: [] },
      totalCount: 0,
      error: 'Search temporarily unavailable'
    });
  }
};
