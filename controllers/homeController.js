// GET /
exports.getHomePage = (req, res) => {
  // If user is logged in, redirect to their dashboard
  if (req.userDoc) {
    const dashMap = { student: '/student/dashboard', teacher: '/teacher/dashboard', admin: '/admin/dashboard' };
    return res.redirect(dashMap[req.userDoc.role] || '/student/dashboard');
  }
  res.render('home', {
    title: 'NCERT LMS - India\'s AI-Powered Learning Platform for Classes 1-12',
    userDoc: null,
    success: req.query.success || null,
    error: req.query.error || null
  });
};
