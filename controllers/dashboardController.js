/**
 * Dashboard Controller
 * Routes authenticated requests to the appropriate role-based dashboard gateway.
 */

const dashboardService = require('../services/dashboardService');

// Gateway landing page router
exports.getDashboardRedirect = (req, res) => {
  if (!req.userDoc) {
    return res.redirect('/login');
  }

  const role = req.userDoc.role || 'student';
  res.redirect(`/${role}/dashboard`);
};
