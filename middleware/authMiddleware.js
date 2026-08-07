/**
 * Authentication Middleware
 * Validates the Express Session and attaches user context.
 */

const notificationService = require('../services/notificationService');

module.exports = async (req, res, next) => {
  // Expose defaults to views
  res.locals.user = null;
  res.locals.userDoc = null;
  res.locals.unreadNotifications = 0;

  let sessionUser = req.session && req.session.user ? req.session.user : null;

  // --- PRODUCTION AUTH LOGIC ---
  if (!sessionUser) {
    // Save attempted URL to redirect back after login
    req.session = req.session || {};
    req.session.redirectTo = req.originalUrl;
    return res.redirect('/login?error=Please+sign+in+to+access+this+page.');
  }

  // Teacher status check: if for some reason a pending/suspended teacher got a session, block them
  if (sessionUser.role === 'teacher' && sessionUser.status !== 'active') {
    req.session.destroy();
    let statusMsg = 'Your teacher account is pending admin approval.';
    if (sessionUser.status === 'suspended') {
      statusMsg = 'Your account has been suspended by the administrator.';
    } else if (sessionUser.status === 'rejected') {
      statusMsg = 'Your registration request has been rejected.';
    }
    return res.redirect(`/login?error=${encodeURIComponent(statusMsg)}`);
  }

  // --- LEGACY MIGRATION & CANONICAL PROFILE LOADING ---
  try {
    const { db } = require('../config/firebase');
    const userRef = db.collection('users').doc(sessionUser.uid);
    const doc = await userRef.get();
    
    if (doc.exists) {
      let userData = doc.data();
      let needsUpdate = false;
      
      // Ensure canonical avatar structure
      if (!userData.avatar || typeof userData.avatar !== 'object' || !userData.avatar.id) {
        userData.avatar = { type: 'preset', id: 'study-blue', imageUrl: '/avatars/study-blue.svg' };
        needsUpdate = true;
      }
      
      // Ensure canonical settings structure
      if (!userData.settings) {
        userData.settings = { theme: 'light' };
        needsUpdate = true;
      }
      
      // Save migrated data to db
      if (needsUpdate) {
        await userRef.update({ avatar: userData.avatar, settings: userData.settings, updatedAt: new Date() });
      }
      
      // Overwrite sessionUser with fresh db data
      sessionUser = { ...sessionUser, ...userData };
      req.session.user = sessionUser;
    }
  } catch(err) {
    console.error('Error in auth middleware user fetch/migration:', err);
  }

  // Attach user information to request context
  req.user = sessionUser;
  req.userDoc = sessionUser; // Map for backwards compatibility with existing templates expecting userDoc

  // Expose user information globally to EJS templates
  res.locals.user = sessionUser;
  res.locals.userDoc = sessionUser;
  
  // Get unread notifications count
  try {
    if (notificationService && notificationService.getUnreadCount) {
      const count = await notificationService.getUnreadCount(sessionUser.uid);
      res.locals.unreadNotifications = count || 0;
    }
  } catch (notifErr) {
    console.warn("Failed to fetch unread notifications count:", notifErr);
  }

  next();
};
