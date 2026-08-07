/**
 * Authentication Controller
 * Handles user registration, login session creation, password reset rendering, and logout.
 */

const { auth } = require('../config/firebase');
const { createUserDoc, getUserDoc, updateUserDoc, db } = require('../utils/firebaseHelpers');
const emailService = require('../services/emailService');

const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY;

exports.loginPage = (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect(`/${req.session.user.role}/dashboard`);
  }
  res.render('login', { 
    title: 'Login - NCERT LMS',
    error: req.query.error || null,
    success: req.query.success || null
  });
};

exports.registerPage = (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect(`/${req.session.user.role}/dashboard`);
  }
  res.render('register', { 
    title: 'Register - NCERT LMS',
    error: req.query.error || null,
    success: req.query.success || null
  });
};

exports.forgotPasswordPage = (req, res) => {
  res.render('forgot-password', { 
    title: 'Reset Password - NCERT LMS',
    error: req.query.error || null,
    success: req.query.success || null
  });
};

exports.sessionLogin = async (req, res) => {
  const { idToken, requestedRole, fullName, phone, institution, qualification, experience, subjects } = req.body;
  
  if (!idToken) {
    return res.status(400).json({ success: false, error: 'No ID token provided' });
  }

  try {
    const decodedClaims = await auth.verifyIdToken(idToken);
    
    let userDoc;
    try {
      userDoc = await getUserDoc(decodedClaims.uid);
    } catch (e) { }

    const isSuperAdmin = decodedClaims.email === 'jeediguntasowmya@gmail.com';
    const finalRole = isSuperAdmin ? 'admin' : (userDoc?.role || requestedRole || 'student');

    if (!userDoc) {
      const email = decodedClaims.email || '';
      const finalName = fullName || decodedClaims.name || email.split('@')[0];
      const finalStatus = finalRole === 'teacher' ? 'pending' : 'active';
      const provider = decodedClaims.firebase?.sign_in_provider || 'password';
      
      const { getDefaultAvatarForUid } = require('../utils/avatarHelpers');
      const defaultAvatar = getDefaultAvatarForUid(decodedClaims.uid);

      await createUserDoc(decodedClaims.uid, {
        fullName: finalName,
        email,
        role: finalRole,
        status: finalStatus,
        isVerified: decodedClaims.email_verified || false,
        avatar: defaultAvatar,
        institution: institution || '',
        qualification: qualification || '',
        experience: experience || '',
        subjects: subjects || '',
        phone: phone || '',
        provider: provider
      });
      userDoc = await getUserDoc(decodedClaims.uid);
    } else if (isSuperAdmin && userDoc.role !== 'admin') {
      await updateUserDoc(decodedClaims.uid, { role: 'admin', status: 'active' });
      userDoc.role = 'admin';
      userDoc.status = 'active';
    }

    if (userDoc.role === 'teacher' && userDoc.status !== 'active') {
      return res.status(403).json({ success: false, error: 'Your teacher account is awaiting administrator approval.' });
    }

    req.session.user = {
      uid: decodedClaims.uid,
      email: userDoc.email,
      role: userDoc.role,
      status: userDoc.status,
      displayName: userDoc.fullName
    };

    await updateUserDoc(decodedClaims.uid, { lastLogin: new Date() });

    const redirectTo = req.session.redirectTo || `/${userDoc.role}/dashboard`;
    delete req.session.redirectTo;
    
    req.session.save((err) => {
      if (err) {
        console.error('Session save error:', err);
        return res.status(500).json({ success: false, error: 'Session could not be saved' });
      }
      return res.json({ 
        success: true, 
        redirectUrl: redirectTo,
        user: req.session.user
      });
    });

  } catch (error) {
    console.error('Session login error:', error);
    return res.status(401).json({ success: false, error: 'Verification failed' });
  }
};

exports.logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("LOGOUT ERROR", err);
      return res.status(500).send("Logout failed");
    }
    res.clearCookie("connect.sid");
    return res.redirect("/login");
  });
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.redirect('/forgot-password?error=Email+is+required.');
  }

  try {
    const link = await auth.generatePasswordResetLink(email);
    
    try {
      if (emailService && emailService.sendPasswordResetEmail) {
        await emailService.sendPasswordResetEmail(email, link);
      } else {
        console.log("Reset link:", link);
      }
    } catch (emailErr) {
      console.warn("Could not send email, link:", link);
    }
    
    res.redirect('/forgot-password?success=Password+reset+link+sent+to+your+email.');
  } catch (error) {
    console.error('Forgot password error:', error);
    // Silent failure for security
    res.redirect('/forgot-password?success=If+the+email+exists,+a+reset+link+has+been+sent.');
  }
};
