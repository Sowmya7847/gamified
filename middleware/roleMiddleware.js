/**
 * Role Verification Middleware
 * Restricts access to specific user roles and redirects mismatching roles.
 */

module.exports = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.userDoc) {
      if (req.method === 'POST') {
        return res.status(401).send("Authentication required");
      }
      return res.redirect('/login?error=Authentication+required.');
    }

    const userRole = req.userDoc.role;
    console.log(`[DEBUG] roleMiddleware check: path='${req.originalUrl}', userRole='${userRole}', allowedRoles=${JSON.stringify(allowedRoles)}`);

    if (allowedRoles.includes(userRole)) {
      // Super Admin Lock
      if (userRole === 'admin' && req.userDoc.email !== 'jeediguntasowmya@gmail.com') {
        console.warn(`Unauthorized Super Admin access attempt by: ${req.userDoc.email}`);
        if (req.method === 'POST') {
          return res.status(403).send("Unauthorized");
        }
        return res.redirect('/?error=Unauthorized+Super+Admin+access.');
      }
      
      // Teacher Active Check
      if (userRole === 'teacher' && req.userDoc.status !== 'active') {
        if (req.method === 'POST') {
          return res.status(403).send("Your teacher account is pending or suspended.");
        }
        return res.redirect('/login?error=Your+teacher+account+is+pending+or+suspended.');
      }

      return next();
    }

    console.warn(`Unauthorized role access attempt: User ${req.userDoc.email} (${userRole}) tried to access route requiring ${allowedRoles.join(', ')}`);

    if (req.method === 'POST') {
      return res.status(403).send("Unauthorized");
    }

    // Automatic redirection to the user's correct dashboard for GET requests
    switch (userRole) {
      case 'student':
        return res.redirect('/student/dashboard?error=Access+restricted+to+student+area.');
      case 'teacher':
        return res.redirect('/teacher/dashboard?error=Access+restricted+to+teacher+area.');
      case 'admin':
        return res.redirect('/admin/dashboard?error=Access+restricted+to+admin+area.');
      default:
        return res.redirect('/?error=Unauthorized+access.');
    }
  };
};
