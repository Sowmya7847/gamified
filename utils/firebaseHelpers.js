/**
 * Firebase Firestore Reusable Helper Functions
 */

const { db } = require('../config/firebase');

/**
 * Creates or overwrites a user document in Firestore with default gamification fields.
 * @param {string} uid - User ID from Firebase Auth
 * @param {object} data - Initial registration data (email, fullName, institutionName)
 * @returns {Promise<void>}
 */
const createUserDoc = async (uid, data) => {
  const userRef = db.collection('users').doc(uid);
  
  const defaultUserDoc = {
    uid: uid,
    fullName: data.fullName || '',
    email: data.email || '',
    institutionName: data.institutionName || '',
    role: data.role || 'student', // default student role
    profileImage: data.profileImage || null,
    
    // Gamification defaults
    ecoPoints: 0,
    level: 1,
    badges: [],
    lessonsCompleted: 0,
    quizzesCompleted: 0,
    challengesCompleted: 0,
    
    createdAt: new Date(),
    updatedAt: new Date(),
    lastLogin: new Date(),
    status: data.status || 'active',
    isVerified: data.isVerified || false,
    provider: data.provider || 'password'
  };

  await userRef.set(defaultUserDoc, { merge: true });
};

/**
 * Retrieves a user document by UID from Firestore.
 * @param {string} uid - User ID
 * @returns {Promise<object|null>} - Returns the document data or null if not found
 */
const getUserDoc = async (uid) => {
  const userRef = db.collection('users').doc(uid);
  const doc = await userRef.get();
  
  if (!doc.exists) {
    return null;
  }
  return doc.data();
};

/**
 * Updates a user's document in Firestore.
 * @param {string} uid - User ID
 * @param {object} updateData - Object containing fields to update
 * @returns {Promise<void>}
 */
const updateUserDoc = async (uid, updateData) => {
  const userRef = db.collection('users').doc(uid);
  await userRef.update({
    ...updateData,
    updatedAt: new Date(),
    lastLogin: updateData.lastLogin || new Date() // automatically record active logins
  });
};

/**
 * Ensures that required Firestore collections exist by running empty operations.
 * Real collections are created automatically on document insertion.
 */
const checkCollections = async () => {
  const collections = ['users', 'lessons', 'quizzes', 'challenges', 'badges', 'leaderboard', 'progress', 'certificates'];
  console.log('Phase 2 empty collections mapped:', collections.join(', '));
};

module.exports = {
  createUserDoc,
  getUserDoc,
  updateUserDoc,
  checkCollections
};
