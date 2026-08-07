const admin = require('firebase-admin');

// Since Node 18+, fetch is global. Let's rely on global fetch.
const API_KEY = 'AIzaSyAKchV9-hAS-ErZ_ZkolCdY0862dZIu6Rg';

async function runTests() {
  console.log("Starting tests...");
  
  // Initialize Admin
  const { admin } = require('./config/firebase');

  const uid = 'test-student-' + Date.now();
  const email = `student${Date.now()}@example.com`;
  
  console.log("TEST 1: Student registration & session");
  let userRecord;
  try {
    userRecord = await admin.auth().createUser({
      uid: uid,
      email: email,
      password: 'password123',
      displayName: 'Test Student'
    });
    console.log("Firebase user created.");
  } catch (e) {
    console.error("Failed to create Firebase user:", e);
    return;
  }

  // Generate Custom Token
  const customToken = await admin.auth().createCustomToken(uid);
  
  // Exchange for ID Token
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true })
  });
  const data = await res.json();
  const idToken = data.idToken;
  
  if (!idToken) {
    console.error("Failed to get ID token", data);
    return;
  }

  // Call POST /auth/session
  const sessionRes = await fetch('http://localhost:3000/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken, requestedRole: 'student', fullName: 'Test Student' })
  });
  
  const sessionData = await sessionRes.json();
  console.log("Session response:", sessionData);
  
  if (sessionData.success && sessionData.redirectUrl === '/student/dashboard') {
    console.log("PASS: Student redirect correct.");
  } else {
    console.log("FAIL: Student redirect incorrect.", sessionData);
  }

  const cookies = sessionRes.headers.raw ? sessionRes.headers.raw()['set-cookie'] : sessionRes.headers.get('set-cookie');
  console.log("Set-Cookie header:", cookies);

  // Check Firestore
  const db = admin.firestore();
  const doc = await db.collection('users').doc(uid).get();
  if (doc.exists) {
    console.log("PASS: Firestore profile exists.");
    const docData = doc.data();
    if (docData.role === 'student' && docData.status === 'active') {
      console.log("PASS: Role/Status are correct.");
    } else {
      console.log("FAIL: Role/Status incorrect.", docData);
    }
  } else {
    console.log("FAIL: Firestore profile not found.");
  }

  console.log("TEST 10: Duplicate user prevention & Role Spoofing");
  // Post again
  const sessionRes2 = await fetch('http://localhost:3000/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken, requestedRole: 'admin', fullName: 'Hacker' })
  });
  const sessionData2 = await sessionRes2.json();
  const doc2 = await db.collection('users').doc(uid).get();
  if (doc2.data().role === 'student') {
    console.log("PASS: Role spoofing prevented.");
  } else {
    console.log("FAIL: Role spoofing succeeded.", doc2.data());
  }

  console.log("TEST 5: Teacher registration (pending status)");
  const tUid = 'test-teacher-' + Date.now();
  const tEmail = `teacher${Date.now()}@example.com`;
  await admin.auth().createUser({ uid: tUid, email: tEmail, password: 'password123' });
  const tCustomToken = await admin.auth().createCustomToken(tUid);
  const tRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: tCustomToken, returnSecureToken: true })
  });
  const tData = await tRes.json();
  const tSessionRes = await fetch('http://localhost:3000/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: tData.idToken, requestedRole: 'teacher', fullName: 'Test Teacher' })
  });
  
  if (tSessionRes.status === 403) {
    console.log("PASS: Pending teacher login blocked.");
  } else {
    console.log("FAIL: Pending teacher login succeeded.", await tSessionRes.json());
  }

  console.log("DONE");
  process.exit(0);
}

runTests();
