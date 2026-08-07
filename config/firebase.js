/**
 * Firebase Service Configuration
 * Initializes and configures the Firebase Admin SDK.
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const serviceAccountPath = path.join(__dirname, '../firebase/serviceAccountKey.json');

let db;
let auth;
let bucket;

try {
  // Ensure the Admin SDK is not initialized multiple times
  if (admin.apps.length === 0) {
    const defaultBucket = process.env.FIREBASE_STORAGE_BUCKET || 'sjglp-2805c.appspot.com';

    if (fs.existsSync(serviceAccountPath)) {
      const serviceAccount = require(serviceAccountPath);
      
      // Basic check to see if key is a placeholder or actual key
      if (serviceAccount.private_key && serviceAccount.private_key.includes('PLACEHOLDER_KEY_HERE')) {
        console.warn('WARNING: firebase/serviceAccountKey.json contains placeholders. Using project defaults.');
        admin.initializeApp({
          projectId: 'sjglp-2805c',
          storageBucket: defaultBucket
        });
      } else {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          storageBucket: defaultBucket
        });
        console.log('Firebase Admin SDK initialized successfully via serviceAccountKey.json.');
      }
    } else {
      console.log('Service account file not found. Falling back to default project configs.');
      admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || 'sjglp-2805c',
        storageBucket: defaultBucket
      });
    }
  }

  db = admin.firestore();

  // Configure Firestore settings to reduce stream timeout errors
  db.settings({
    ignoreUndefinedProperties: true  // Prevent errors from undefined field values
  });

  auth = admin.auth();
  bucket = admin.storage().bucket();
} catch (error) {
  console.error('CRITICAL: Firebase Admin SDK failed to initialize:', error);
}

module.exports = {
  admin,
  db,
  auth,
  bucket
};
