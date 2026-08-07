/**
 * Seed Test Users
 * Creates default student, teacher, and admin accounts in Firebase Authentication
 * and logs their profiles inside the Firestore 'users' collection.
 */

const { db, auth } = require('../config/firebase');

const USERS_TO_SEED = [
  {
    email: 'student@test.com',
    password: 'Student@123',
    fullName: 'Test Student',
    role: 'student',
    school: 'Eco Academy Test'
  },
  {
    email: 'teacher@test.com',
    password: 'Teacher@123',
    fullName: 'Test Teacher',
    role: 'teacher',
    school: 'Eco Academy Test'
  },
  {
    email: 'admin@test.com',
    password: 'Admin@123',
    fullName: 'Test Admin',
    role: 'admin',
    school: 'Eco Academy Test'
  }
];

async function seedUsers() {
  console.log('--- STARTING FIREBASE USER SEEDING PROCESS ---');

  for (const user of USERS_TO_SEED) {
    try {
      console.log(`Checking existence for user: ${user.email}...`);
      
      let userRecord;
      try {
        userRecord = await auth.getUserByEmail(user.email);
        console.log(`User ${user.email} already exists in Firebase Auth. (UID: ${userRecord.uid})`);
      } catch (err) {
        if (err.code === 'auth/user-not-found') {
          console.log(`User ${user.email} not found. Creating new Firebase Auth account...`);
          userRecord = await auth.createUser({
            email: user.email,
            password: user.password,
            displayName: user.fullName
          });
          console.log(`✔ Auth account created for ${user.email} (UID: ${userRecord.uid})`);
        } else {
          throw err;
        }
      }

      // Check Firestore doc
      const userRef = db.collection('users').doc(userRecord.uid);
      const doc = await userRef.get();

      if (!doc.exists) {
        console.log(`Creating Firestore document for ${user.email}...`);
        await userRef.set({
          uid: userRecord.uid,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          institution: user.school,
          class: '10-A',
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log(`✔ Firestore document registered.`);
      } else {
        console.log(`Firestore document already exists for ${user.email}.`);
      }

    } catch (error) {
      console.error(`❌ Error seeding user ${user.email}:`, error.message);
    }
  }

  console.log('--- USER SEEDING COMPLETED ---');
}

seedUsers().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
