const { db, auth } = require('../config/firebase');

exports.getSettings = async (req, res) => {
  try {
    const userId = req.session.user.uid;
    const docRef = db.collection('users').doc(userId);
    const docSnap = await docRef.get();
    
    let userDoc = req.userDoc;
    if (docSnap.exists) {
      userDoc = docSnap.data();
    }
    
    res.render('settings', {
      title: 'Settings - NCERT LMS',
      userDoc,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading settings:', error);
    res.status(500).send('Failed to load settings');
  }
};

exports.postProfileSettings = async (req, res) => {
  try {
    const userId = req.session.user.uid;
    const { fullName, classLevel, school, bio, phone, subjects } = req.body;
    
    const updates = {
      fullName: fullName || req.userDoc.fullName,
      updatedAt: new Date(),
      'profile.classLevel': classLevel || req.userDoc.profile?.classLevel || '',
      'profile.school': school || req.userDoc.profile?.school || '',
      'profile.bio': bio || req.userDoc.profile?.bio || '',
      'profile.phone': phone || req.userDoc.profile?.phone || '',
      'profile.subjects': subjects || req.userDoc.profile?.subjects || ''
    };

    await db.collection('users').doc(userId).update(updates);
    
    // Also update auth display name if name changed
    if (fullName && fullName !== req.userDoc.fullName) {
       await auth.updateUser(userId, { displayName: fullName });
       req.session.user.name = fullName;
    }
    
    res.redirect('/settings?success=Account+settings+updated+successfully');
  } catch (error) {
    console.error(error);
    res.redirect('/settings?error=Failed+to+update+account+settings');
  }
};

exports.postPreferences = async (req, res) => {
  try {
    const userId = req.session.user.uid;
    const { theme, language } = req.body;
    
    const updates = {
      updatedAt: new Date(),
      'preferences.theme': theme || 'light',
      'preferences.language': language || 'en'
    };
    
    await db.collection('users').doc(userId).update(updates);
    res.redirect('/settings?success=Preferences+updated');
  } catch (error) {
    console.error(error);
    res.redirect('/settings?error=Failed+to+update+preferences');
  }
};

exports.postNotifications = async (req, res) => {
  try {
    const userId = req.session.user.uid;
    
    // Checkboxes are only present in req.body if checked.
    const updates = {
      updatedAt: new Date(),
      'preferences.emailNotifications': !!req.body.emailNotifications,
      'preferences.pushNotifications': !!req.body.pushNotifications,
      'preferences.assignmentNotifications': !!req.body.assignmentNotifications,
      'preferences.courseNotifications': !!req.body.courseNotifications,
      'preferences.liveClassNotifications': !!req.body.liveClassNotifications,
      'preferences.aiNotifications': !!req.body.aiNotifications,
      'preferences.announcementNotifications': !!req.body.announcementNotifications,
    };
    
    await db.collection('users').doc(userId).update(updates);
    res.redirect('/settings?success=Notification+preferences+updated');
  } catch (error) {
    console.error(error);
    res.redirect('/settings?error=Failed+to+update+notifications');
  }
};

exports.postPrivacy = async (req, res) => {
  try {
    const userId = req.session.user.uid;
    const { profileVisibility } = req.body;
    
    const updates = {
      updatedAt: new Date(),
      'privacy.profileVisibility': profileVisibility || 'private',
      'privacy.showEmail': !!req.body.showEmail,
      'privacy.showProgress': !!req.body.showProgress
    };
    
    await db.collection('users').doc(userId).update(updates);
    res.redirect('/settings?success=Privacy+settings+updated');
  } catch (error) {
    console.error(error);
    res.redirect('/settings?error=Failed+to+update+privacy');
  }
};

exports.postSecurity = async (req, res) => {
  try {
    const userId = req.session.user.uid;
    const { currentPassword, newPassword } = req.body;
    
    if (newPassword && newPassword.length >= 6) {
       await auth.updateUser(userId, { password: newPassword });
       await db.collection('users').doc(userId).update({
         'security.lastPasswordChangeAt': new Date()
       });
    }
    
    res.redirect('/settings?success=Security+settings+updated');
  } catch (error) {
    console.error(error);
    res.redirect('/settings?error=Failed+to+update+security.+Password+must+be+at+least+6+characters.');
  }
};
