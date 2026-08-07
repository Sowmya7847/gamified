/**
 * Test Common Controller
 * Handles shared redirections or public routes.
 */

// Common entry point for testzes route
exports.getTestzesHub = (req, res) => {
  if (req.userDoc.role === 'teacher') {
    res.redirect('/teacher/test/test-list');
  } else if (req.userDoc.role === 'admin') {
    res.redirect('/admin/dashboard');
  } else {
    res.redirect('/student/test/test-list');
  }
};
