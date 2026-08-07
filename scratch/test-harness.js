/**
 * Phase 2 E2E/Integration Test Harness
 * Mocks the Firebase Admin SDK and performs automated HTTP request validation.
 */

const path = require('path');

// 1. Setup Mock Firebase Admin Exports before importing App
const mockFirebase = {
  admin: {},
  db: {
    collection: (colName) => {
      return {
        doc: (docId) => {
          return {
            set: async (data) => {
              console.log(`   [Mock Firestore] SET collection(${colName}), doc(${docId})`);
              return { writeTime: new Date() };
            },
            get: async () => {
              console.log(`   [Mock Firestore] GET collection(${colName}), doc(${docId})`);
              if (docId === 'non_existent_uid') {
                return { exists: false };
              }
              // Map simulated roles based on UID prefix
              let role = 'student';
              if (docId.startsWith('teacher')) role = 'teacher';
              if (docId.startsWith('admin')) role = 'admin';

              return {
                exists: true,
                data: () => ({
                  uid: docId,
                  fullName: 'John Doe',
                  email: `${role}@school.edu`,
                  institutionName: 'Greenwood College',
                  role: role,
                  profileImage: null,
                  ecoPoints: 150,
                  level: 2,
                  badges: ['Waste Warrior'],
                  lessonsCompleted: 3,
                  quizzesCompleted: 2,
                  challengesCompleted: 1,
                  createdAt: new Date(),
                  lastLogin: new Date(),
                  status: 'active',
                  isVerified: true
                })
              };
            },
            update: async (data) => {
              console.log(`   [Mock Firestore] UPDATE collection(${colName}), doc(${docId})`, data);
              return { writeTime: new Date() };
            }
          };
        }
      };
    }
  },
  auth: {
    createUser: async (data) => {
      console.log(`   [Mock Firebase Auth] createUser: ${data.email}`);
      if (data.email === 'existing@school.edu') {
        const err = new Error('Email already exists');
        err.code = 'auth/email-already-exists';
        throw err;
      }
      return { uid: 'mocked_new_uid_' + Math.random().toString(36).substr(2, 5) };
    },
    createSessionCookie: async (idToken, options) => {
      console.log(`   [Mock Firebase Auth] createSessionCookie for ID Token: ${idToken}`);
      return 'mock_cookie_session_for_' + idToken;
    },
    verifySessionCookie: async (sessionCookie, checkRevoked) => {
      console.log(`   [Mock Firebase Auth] verifySessionCookie: ${sessionCookie}`);
      if (sessionCookie.includes('invalid') || !sessionCookie.startsWith('mock_cookie_session_for_')) {
        throw new Error('Invalid session cookie signature.');
      }
      
      const payload = sessionCookie.replace('mock_cookie_session_for_', '');
      let uid = 'student_uid_123';
      let email = 'student@school.edu';

      if (payload.includes('teacher')) {
        uid = 'teacher_uid_456';
        email = 'teacher@school.edu';
      } else if (payload.includes('admin')) {
        uid = 'admin_uid_789';
        email = 'admin@school.edu';
      }

      return {
        uid,
        email,
        name: 'John Doe',
        email_verified: true
      };
    }
  },
  bucket: {
    file: (name) => ({
      getSignedUrl: async () => ['https://mock-storage.url/' + name]
    })
  }
};

// Inject Mock into Node require cache
const firebaseConfigPath = path.resolve(__dirname, '../config/firebase.js');
require.cache[firebaseConfigPath] = {
  id: firebaseConfigPath,
  filename: firebaseConfigPath,
  loaded: true,
  exports: mockFirebase
};

// 2. Start App on a testing Port
process.env.PORT = 4000;
process.env.NODE_ENV = 'test';
const app = require('../app');

const testCases = [];
let passCount = 0;
let failCount = 0;

function runTestCase(name, checkFn) {
  testCases.push({ name, checkFn });
}

// 3. Define Tests
// Test A: Public Landing
runTestCase('1. Get Home Page (/) - Render HTML', async () => {
  const res = await fetch('http://localhost:4000/');
  const text = await res.text();
  const ok = res.status === 200 && text.includes('EcoPlatform');
  return { ok, details: `Status: ${res.status}` };
});

// Test B: Auth Redirection
runTestCase('2. Access Protected Route without Auth (/student/dashboard) - Redirect to Login', async () => {
  const res = await fetch('http://localhost:4000/student/dashboard', { redirect: 'manual' });
  const location = res.headers.get('location');
  const ok = res.status === 302 && location && location.includes('/login');
  return { ok, details: `Status: ${res.status}, Redirect: ${location}` };
});

// Test C: 404 Route
runTestCase('3. Access Invalid Route (/invalid-page-xyz) - Show Custom 404', async () => {
  const res = await fetch('http://localhost:4000/invalid-page-xyz');
  const text = await res.text();
  const ok = res.status === 404 && text.includes('Ecosystem Path Not Found') && text.includes('/invalid-page-xyz');
  return { ok, details: `Status: ${res.status}` };
});

// Test D: Form Registrations
runTestCase('4. Post Registration (Passwords mismatch) - Error alert', async () => {
  const params = new URLSearchParams({
    fullName: 'Test Guy',
    institutionName: 'High School',
    email: 'test@school.edu',
    password: 'password123',
    confirmPassword: 'password456'
  });
  
  const res = await fetch('http://localhost:4000/register', {
    method: 'POST',
    body: params,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  
  const text = await res.text();
  const ok = res.status === 200 && text.includes('Passwords do not match');
  return { ok, details: `Status: ${res.status}, Contains error: ${text.includes('Passwords do not match')}` };
});

runTestCase('5. Post Registration (Weak Password) - Error alert', async () => {
  const params = new URLSearchParams({
    fullName: 'Test Guy',
    institutionName: 'High School',
    email: 'test@school.edu',
    password: '123',
    confirmPassword: '123'
  });
  
  const res = await fetch('http://localhost:4000/register', {
    method: 'POST',
    body: params,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  
  const text = await res.text();
  const ok = res.status === 200 && text.includes('Password must be at least 6 characters');
  return { ok, details: `Status: ${res.status}` };
});

runTestCase('6. Post Registration (Successful) - Redirect to Login', async () => {
  const params = new URLSearchParams({
    fullName: 'Test Success',
    institutionName: 'College of Science',
    email: 'fresh@school.edu',
    password: 'password123',
    confirmPassword: 'password123'
  });
  
  const res = await fetch('http://localhost:4000/register', {
    method: 'POST',
    body: params,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    redirect: 'manual'
  });
  
  const location = res.headers.get('location');
  const ok = res.status === 302 && location && location.includes('/login?success=');
  return { ok, details: `Status: ${res.status}, Redirect: ${location}` };
});

// Test E: Session Logins
runTestCase('7. Session Login Token verification & Redirection (Student)', async () => {
  const res = await fetch('http://localhost:4000/sessionLogin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: 'student_token' })
  });
  
  const data = await res.json();
  const ok = res.status === 200 && data.status === 'success' && data.redirectUrl === '/student/dashboard';
  return { ok, details: `Status: ${res.status}, RedirectUrl: ${data.redirectUrl}` };
});

runTestCase('8. Session Login Token verification & Redirection (Teacher)', async () => {
  const res = await fetch('http://localhost:4000/sessionLogin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: 'teacher_token' })
  });
  
  const data = await res.json();
  const ok = res.status === 200 && data.status === 'success' && data.redirectUrl === '/teacher/dashboard';
  return { ok, details: `Status: ${res.status}, RedirectUrl: ${data.redirectUrl}` };
});

// Test F: Authorized Dashboard Access
runTestCase('9. Authorized Access to Student Dashboard', async () => {
  const res = await fetch('http://localhost:4000/student/dashboard', {
    headers: {
      'Cookie': 'session=mock_cookie_session_for_student_token'
    }
  });
  
  const text = await res.text();
  const ok = res.status === 200 && text.includes('STUDENT PORTAL');
  return { ok, details: `Status: ${res.status}, Contains Portal: ${text.includes('STUDENT PORTAL')}` };
});

// Test G: Role Mismatch Redirects
runTestCase('10. Unauthorized Role Access (Student accessing Teacher Dashboard) - Redirect', async () => {
  const res = await fetch('http://localhost:4000/teacher/dashboard', {
    headers: {
      'Cookie': 'session=mock_cookie_session_for_student_token'
    },
    redirect: 'manual'
  });
  
  const location = res.headers.get('location');
  const ok = res.status === 302 && location && location.includes('/student/dashboard?error=');
  return { ok, details: `Status: ${res.status}, Redirect: ${location}` };
});

// Test H: Profile View Rendering
runTestCase('11. Retrieve Protected Profile Page', async () => {
  const res = await fetch('http://localhost:4000/profile', {
    headers: {
      'Cookie': 'session=mock_cookie_session_for_student_token'
    }
  });
  
  const text = await res.text();
  const ok = res.status === 200 && text.includes('Account Profile Details') && text.includes('Eco Points');
  return { ok, details: `Status: ${res.status}` };
});

// Test I: Logout
runTestCase('12. User Logout clears Cookie', async () => {
  const res = await fetch('http://localhost:4000/logout', { redirect: 'manual' });
  const cookies = res.headers.get('set-cookie');
  const location = res.headers.get('location');
  const ok = res.status === 302 && cookies && cookies.includes('session=;');
  return { ok, details: `Status: ${res.status}, Cookie Header: ${cookies}, Redirect: ${location}` };
});

// 4. Executing Suite
async function start() {
  console.log('==================================================');
  console.log('Starting Phase 2 Automated Route & Middleware Verification');
  console.log('==================================================');
  
  // Wait for server to boot
  await new Promise(r => setTimeout(r, 1000));
  
  for (const tc of testCases) {
    try {
      const result = await tc.checkFn();
      if (result.ok) {
        passCount++;
        console.log(`[PASS] ${tc.name}`);
      } else {
        failCount++;
        console.log(`[FAIL] ${tc.name}`);
        console.log(`       Details: ${result.details}`);
      }
    } catch (err) {
      failCount++;
      console.log(`[ERROR] ${tc.name}`);
      console.log(`        Exception: ${err.message}`);
    }
  }

  console.log('==================================================');
  console.log(`VERIFICATION SUMMARY: ${passCount} PASSED, ${failCount} FAILED.`);
  console.log('==================================================');
  
  process.exit(failCount === 0 ? 0 : 1);
}

start();
