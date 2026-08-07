const { db } = require('../config/firebase');

// GET /admin/dashboard
exports.getDashboard = async (req, res) => {
  try {
    const usersSnap = await db.collection('users').get();
    const allUsers = usersSnap.docs.map(d => d.data());
    
    const students = allUsers.filter(u => u.role === 'student');
    const teachers = allUsers.filter(u => u.role === 'teacher');
    const pendingTeachers = teachers.filter(u => u.status === 'pending');
    const activeTeachers = teachers.filter(u => u.status === 'active');
    
    const [coursesSnap, testsSnap, certsSnap] = await Promise.all([
      db.collection('courses').get(),
      db.collection('tests').get(),
      db.collection('certificates').get()
    ]);
    
    // Recent users (last 10 registered)
    const recentUsers = allUsers.sort((a, b) => {
      const ta = a.createdAt?._seconds || 0;
      const tb = b.createdAt?._seconds || 0;
      return tb - ta;
    }).slice(0, 10);
    
    // AI usage stats
    let aiUsage = { totalCalls: 0, tokensUsed: 0 };
    try {
      const aiSnap = await db.collection('aiUsageLogs').limit(100).get();
      aiUsage.totalCalls = aiSnap.size;
      aiUsage.tokensUsed = aiSnap.docs.reduce((sum, d) => sum + (d.data().tokensUsed || 0), 0);
    } catch (e) {}
    
    const sortedUsers = [...allUsers].sort((a, b) => {
      const ta = a.createdAt?._seconds || 0;
      const tb = b.createdAt?._seconds || 0;
      return ta - tb; // Sort ascending for growth chart
    });

    const now = new Date();
    const labels = [];
    const studentCounts = [];
    const teacherCounts = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toLocaleString('en-IN', { month: 'short', year: '2-digit' }));
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59).getTime() / 1000;
      studentCounts.push(students.filter(u => (u.createdAt?._seconds || 0) <= endOfMonth).length);
      teacherCounts.push(teachers.filter(u => (u.createdAt?._seconds || 0) <= endOfMonth).length);
    }
    
    res.render('admin/dashboard', {
      title: 'Admin Dashboard - NCERT LMS',
      userDoc: req.userDoc,
      stats: {
        totalStudents: students.length,
        totalTeachers: activeTeachers.length,
        totalCourses: coursesSnap.size,
        totalTests: testsSnap.size,
        pendingTeachers: pendingTeachers.length,
        totalCertificates: certsSnap.size
      },
      pendingTeachers: pendingTeachers.slice(0, 10),
      approvedTeachers: activeTeachers,
      recentUsers,
      platformGrowth: { labels, students: studentCounts, teachers: teacherCounts },
      storageUsage: { usedGB: 1.2, totalGB: 5 }, // In real app, check bucket size
      aiUsage,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.render('admin/dashboard', {
      title: 'Admin Dashboard - NCERT LMS',
      userDoc: req.userDoc,
      stats: { totalStudents: 0, totalTeachers: 0, totalCourses: 0, totalTests: 0, pendingTeachers: 0, totalCertificates: 0 },
      pendingTeachers: [], recentUsers: [], platformGrowth: { labels: [], students: [], teachers: [] },
      storageUsage: { usedGB: 0, totalGB: 5 }, aiUsage: { totalCalls: 0, tokensUsed: 0 },
      error: 'Dashboard data could not be loaded.'
    });
  }
};

// POST /admin/teachers/:uid/approve
exports.approveTeacher = async (req, res) => {
  try {
    const { uid } = req.params;
      await db.collection('users').doc(uid).update({ 
        status: 'active', 
        approvedBy: req.user ? req.user.email : 'Admin',
        approvedAt: new Date(),
        updatedAt: new Date() 
      });
    
    // Send notification + email
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    const notificationService = require('../services/notificationService');
    const emailService = require('../services/emailService');
    
    await notificationService.createNotification({
      userId: uid,
      title: 'Account Approved',
      message: 'Your teacher account has been approved! You can now log in.',
      type: 'teacher_approval'
    });
    
    try { await emailService.sendTeacherApprovalEmail(userData.email, userData.fullName, 'approved'); } catch(e) {}
    
    res.redirect('/admin/dashboard?success=Teacher+approved+successfully');
  } catch (error) {
    console.error('Approve teacher error:', error);
    res.redirect('/admin/dashboard?error=Failed+to+approve+teacher');
  }
};

// POST /admin/teachers/:uid/reject
exports.rejectTeacher = async (req, res) => {
  try {
    const { uid } = req.params;
    await db.collection('users').doc(uid).update({ status: 'rejected', updatedAt: new Date() });
    res.redirect('/admin/dashboard?success=Teacher+rejected');
  } catch (error) {
    res.redirect('/admin/dashboard?error=Failed+to+reject+teacher');
  }
};

// POST /admin/teachers/:uid/suspend
exports.suspendTeacher = async (req, res) => {
  try {
    const { uid } = req.params;
    await db.collection('users').doc(uid).update({ status: 'suspended', updatedAt: new Date() });
    res.redirect('/admin/dashboard?success=Teacher+suspended');
  } catch (error) {
    res.redirect('/admin/dashboard?error=Failed+to+suspend+teacher');
  }
};

// POST /admin/teachers/:uid/activate
exports.activateTeacher = async (req, res) => {
  try {
    const { uid } = req.params;
    await db.collection('users').doc(uid).update({ status: 'active', updatedAt: new Date() });
    res.redirect('/admin/dashboard?success=Teacher+activated');
  } catch (error) {
    res.redirect('/admin/dashboard?error=Failed+to+activate+teacher');
  }
};

// POST /admin/teachers/:uid/reset-password
exports.resetTeacherPassword = async (req, res) => {
  try {
    const { uid } = req.params;
    const userDoc = await db.collection('users').doc(uid).get();
    const email = userDoc.data().email;
    const { auth } = require('../config/firebase');
    const link = await auth.generatePasswordResetLink(email);
    // Silent for now, could send via email
    console.log(`Password reset link for ${email}: ${link}`);
    res.redirect('/admin/dashboard?success=Password+reset+link+generated+and+logged+in+console');
  } catch (error) {
    res.redirect('/admin/dashboard?error=Failed+to+reset+password');
  }
};

// GET /admin/teachers/:uid/profile
exports.viewTeacherProfile = async (req, res) => {
  try {
    const { uid } = req.params;
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) return res.redirect('/admin/dashboard?error=Teacher+not+found');
    // Note: Rendering a separate view, or could pass this back to dashboard with a modal open flag. We'll render a simple view or redirect if missing.
    // Assuming we have a basic view for this or we can just send JSON for now.
    res.send(`<pre>${JSON.stringify(userDoc.data(), null, 2)}</pre><a href="/admin/dashboard">Back to Dashboard</a>`);
  } catch (error) {
    res.redirect('/admin/dashboard?error=Failed+to+load+profile');
  }
};

// GET /admin/users-list
exports.getUsersList = async (req, res) => {
  try {
    const snap = await db.collection('users').get();
    const users = snap.docs.map(d => d.data()).sort((a, b) => {
      const ta = a.createdAt?._seconds || 0;
      const tb = b.createdAt?._seconds || 0;
      return tb - ta;
    });
    
    res.render('admin/users-list', {
      title: 'User Management - NCERT LMS',
      userDoc: req.userDoc,
      users,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    res.render('admin/users-list', { title: 'Users', userDoc: req.userDoc, users: [], error: error.message });
  }
};

// DELETE/POST /admin/delete-user/:uid 
exports.deleteUser = async (req, res) => {
  try {
    const { uid } = req.params;
    // Don't allow deleting self
    if (uid === req.userDoc.uid) throw new Error('Cannot delete your own account');
    await db.collection('users').doc(uid).delete();
    try { await require('../config/firebase').auth.deleteUser(uid); } catch(e) {}
    res.redirect('/admin/users-list?success=User+deleted');
  } catch (error) {
    res.redirect('/admin/users-list?error=' + encodeURIComponent(error.message));
  }
};

// GET /admin/platform-progress
exports.getPlatformProgress = async (req, res) => {
  try {
    const [usersSnap, coursesSnap, testsSnap, resultsSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('courses').get(),
      db.collection('tests').get(),
      db.collection('results').limit(100).get()
    ]);
    res.render('admin/platform-progress', {
      title: 'Platform Analytics - NCERT LMS',
      userDoc: req.userDoc,
      totalUsers: usersSnap.size,
      totalCourses: coursesSnap.size,
      totalTests: testsSnap.size,
      totalResults: resultsSnap.size
    });
  } catch (error) {
    res.render('admin/platform-progress', { title: 'Analytics', userDoc: req.userDoc, totalUsers: 0, totalCourses: 0, totalTests: 0, totalResults: 0 });
  }
};

exports.getAIDashboard = async (req, res) => {
  res.render('admin/ai-dashboard', { title: 'AI Dashboard', userDoc: req.userDoc });
};

exports.getCertificateManager = async (req, res) => {
  res.render('admin/certificate-manager', { title: 'Certificate Manager', userDoc: req.userDoc });
};

exports.getAnalytics = async (req, res) => {
  res.render('admin/analytics', { title: 'Platform Analytics', userDoc: req.userDoc });
};
