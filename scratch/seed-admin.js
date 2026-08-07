const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin
const serviceAccount = require('../config/serviceAccountKey.json');
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function seedAdmin() {
  const email = 'admin@ncrertlms.com';
  const password = 'Admin@123456';
  const fullName = 'System Administrator';
  
  console.log('Seeding Admin User...');
  
  try {
    let userRecord;
    try {
      userRecord = await admin.auth().getUserByEmail(email);
      console.log(`Admin user already exists in Auth with UID: ${userRecord.uid}`);
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        userRecord = await admin.auth().createUser({
          email: email,
          password: password,
          displayName: fullName,
          emailVerified: true
        });
        console.log(`Successfully created new admin user in Auth: ${userRecord.uid}`);
      } else {
        throw error;
      }
    }
    
    // Create/Update Firestore document
    const userRef = db.collection('users').doc(userRecord.uid);
    const userDoc = await userRef.get();
    
    if (userDoc.exists) {
      console.log('Admin document already exists in Firestore. Updating...');
    } else {
      console.log('Creating Admin document in Firestore...');
    }
    
    await userRef.set({
      fullName: fullName,
      email: email,
      role: 'admin',
      status: 'active',
      isVerified: true,
      institutionName: 'NCERT LMS',
      createdAt: userDoc.exists ? userDoc.data().createdAt : admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    
    console.log('Admin user seed completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding admin user:', err);
    process.exit(1);
  }
}

seedAdmin();
