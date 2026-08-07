/**
 * Profile Controller
 * Manages rendering the profile page, editing fields, uploading images,
 * and changing authentication credentials.
 */

const { db } = require('../config/firebase');
const { uploadFileToStorage } = require('../utils/storageHelpers');
const profileService = require('../services/profileService');
const { getDefaultAvatarForUid, getPresetById } = require('../utils/avatarHelpers');
const PRESET_AVATARS = require('../config/avatarPresets');

// Render user profile details and settings page
exports.getProfile = async (req, res) => {
  const userId = req.userDoc.uid;

  try {
    const progressDoc = await db.collection('userProgress').doc(userId).get();
    const achDoc = await db.collection('achievements').doc(userId).get();

    let progress = { totalXp: 0, level: 1, currentStreak: 0 };
    let achievements = { badgesCount: 0, lessonsCount: 0, quizzesCount: 0, challengesCount: 0 };

    if (progressDoc.exists) progress = progressDoc.data();
    if (achDoc.exists) achievements = achDoc.data();

    res.render('profile', {
      title: 'My Profile - NCERT LMS',
      userDoc: req.userDoc,
      progress,
      achievements,
      PRESET_AVATARS,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error rendering profile page:', error);
    res.redirect(`/${req.userDoc.role}/dashboard?error=Failed+to+load+profile.`);
  }
};

// Handle preset avatar selection
exports.postAvatarPreset = async (req, res) => {
  const userId = req.userDoc.uid;
  const { presetId } = req.body;

  try {
    const preset = getPresetById(presetId);
    if (!preset) {
      return res.status(400).json({ success: false, error: 'Invalid preset avatar.' });
    }

    const { getAvatarUrl } = require('../utils/avatarHelpers');
    const avatar = {
      type: 'preset',
      id: preset.id,
      imageUrl: getAvatarUrl(preset.style, preset.seed, preset.color)
    };

    await db.collection('users').doc(userId).update({
      avatar,
      updatedAt: new Date()
    });

    return res.json({ success: true, avatar });
  } catch (error) {
    console.error('Error saving preset avatar:', error);
    return res.status(500).json({ success: false, error: 'Couldn\'t update your profile photo. Please try again.' });
  }
};

// Handle custom avatar upload
exports.postAvatarUpload = async (req, res) => {
  const userId = req.userDoc.uid;

  try {
    if (!req.files || !req.files.avatar || !req.files.avatar[0]) {
      return res.status(400).json({ success: false, error: 'No image provided.' });
    }

    const file = req.files.avatar[0];
    
    // Validate mimetype
    const validMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validMimes.includes(file.mimetype)) {
      return res.status(400).json({ success: false, error: 'Invalid file format. Please upload JPG, PNG, or WEBP.' });
    }

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: 'File is too large. Maximum size is 5MB.' });
    }

    // Extension from mimetype
    const ext = file.mimetype.split('/')[1];
    const dest = `profiles/${userId}/avatar/profile.${ext}`;
    
    const imageUrl = await uploadFileToStorage(file.buffer, dest, file.mimetype);

    const avatar = {
      type: 'upload',
      id: 'custom',
      imageUrl: imageUrl
    };

    await db.collection('users').doc(userId).update({
      avatar,
      updatedAt: new Date()
    });

    return res.json({ success: true, avatar });
  } catch (error) {
    console.error('Error uploading avatar:', error);
    return res.status(500).json({ success: false, error: 'Photo couldn\'t be uploaded. Please choose another image.' });
  }
};

// Remove Photo and Revert to Default/Previous Preset
exports.postAvatarRemove = async (req, res) => {
  const userId = req.userDoc.uid;

  try {
    const defaultAvatar = getDefaultAvatarForUid(userId);
    
    await db.collection('users').doc(userId).update({
      avatar: defaultAvatar,
      updatedAt: new Date()
    });

    return res.json({ success: true, avatar: defaultAvatar });
  } catch (error) {
    console.error('Remove avatar error:', error);
    return res.status(500).json({ success: false, error: 'Failed to remove avatar.' });
  }
};

// Handle general profile info update
exports.postUpdateProfile = async (req, res) => {
  const userId = req.userDoc.uid;
  const { fullName, phone, bio, department, class: userClass, institution, subjects, timezone, twitter, github, linkedin, interests } = req.body;

  try {
    const updateData = {
      fullName: fullName ? fullName.trim() : req.userDoc.fullName,
      interests: Array.isArray(interests) ? interests : (interests ? [interests] : []),
      socialLinks: {
        twitter: twitter ? twitter.trim() : '',
        github: github ? github.trim() : '',
        linkedin: linkedin ? linkedin.trim() : ''
      },
      profile: {
        phone: phone ? phone.trim() : '',
        bio: bio ? bio.trim() : '',
        department: department ? department.trim() : '',
        classLevel: userClass ? userClass.trim() : '',
        school: institution ? institution.trim() : '',
        subjects: subjects ? subjects.trim() : '',
        timezone: timezone ? timezone.trim() : ''
      }
    };

    await profileService.updateProfileData(userId, updateData);
    res.redirect('/profile?success=Profile+settings+saved+successfully.');
  } catch (error) {
    console.error('Error saving profile changes:', error);
    res.redirect('/profile?error=' + encodeURIComponent(error.message));
  }
};

// Handle changing email/password credentials
exports.postUpdateCredentials = async (req, res) => {
  const userId = req.userDoc.uid;
  const { email, password, confirmPassword } = req.body;

  if (password && password !== confirmPassword) {
    return res.redirect('/profile?error=New+passwords+do+not+match.');
  }

  try {
    await profileService.updateAuthCredentials(userId, email ? email.trim() : null, password ? password : null);
    res.redirect('/profile?success=Security+credentials+updated+successfully.');
  } catch (error) {
    console.error('Error saving credential updates:', error);
    res.redirect('/profile?error=' + encodeURIComponent(error.message));
  }
};
