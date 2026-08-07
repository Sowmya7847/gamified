/**
 * Challenge Common Controller
 * Handles shared redirections or public routes.
 */

// Common entry point for challenges route
exports.getChallengesHub = (req, res) => {
  if (req.userDoc.role === 'teacher') {
    res.redirect('/teacher/challenge/challenge-list');
  } else if (req.userDoc.role === 'admin') {
    res.redirect('/admin/dashboard');
  } else {
    res.redirect('/student/challenge/challenge-list');
  }
};
