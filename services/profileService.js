/**
 * Profile Service
 * Manages profile metadata updates in Firestore and credentials changes in Firebase Auth.
 */

const { db, admin } = require('../config/firebase');

/**
 * Update user Firestore profile document.
 * @param {string} userId - Target user ID.
 * @param {object} updateData - Object containing fields to update.
 */
const updateProfileData = async (userId, updateData) => {
  if (!userId) throw new Error('User ID is required to update profile.');

  const ref = db.collection('users').doc(userId);
  
  // Enforce validation and cleanup
  const cleanData = {};
  const allowedFields = [
    'fullName', 'phone', 'bio', 'department', 'class', 
    'institution', 'interests', 'profileImage', 'coverImage',
    'socialLinks', 'status', 'lastLogin', 'avatar',
    'profile', 'preferences', 'privacy', 'security'
  ];

  allowedFields.forEach(field => {
    if (updateData[field] !== undefined) {
      cleanData[field] = updateData[field];
    }
  });

  cleanData.updatedAt = new Date();

  await ref.set(cleanData, { merge: true });
  return cleanData;
};

/**
 * Update email and password credentials directly in Firebase Authentication.
 * @param {string} userId - Target user ID.
 * @param {string} [newEmail] - New email address.
 * @param {string} [newPassword] - New password.
 */
const updateAuthCredentials = async (userId, newEmail, newPassword) => {
  if (!userId) throw new Error('User ID is required to update credentials.');

  const updateParams = {};
  if (newEmail) updateParams.email = newEmail;
  if (newPassword) updateParams.password = newPassword;

  if (Object.keys(updateParams).length === 0) return;

  // Enforce Firebase Admin Auth update
  await admin.auth().updateUser(userId, updateParams);

  // If email was updated, keep Firestore document synchronized
  if (newEmail) {
    await db.collection('users').doc(userId).update({
      email: newEmail,
      updatedAt: new Date()
    });
  }
};

module.exports = {
  updateProfileData,
  updateAuthCredentials
};
