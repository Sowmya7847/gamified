/**
 * Educator QA Verification Script
 * Authenticates as teacher@test.com, resolves the Firebase ID Token,
 * establishes session cookies, and exercises teacher endpoints.
 */

require('dotenv').config();

const API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyAKchV9-hAS-ErZ_ZkolCdY0862dZIu6Rg';

async function runTeacherQa() {
  console.log('--- STARTING TEACHER USER QA SIMULATION FLOW ---');

  try {
    // 1. Authenticate with Firebase REST API
    console.log('1. Signing in via Firebase Auth REST API...');
    const signInUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`;
    
    const authRes = await fetch(signInUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'teacher@test.com',
        password: 'Teacher@123',
        returnSecureToken: true
      })
    });

    const authData = await authRes.json();
    if (!authRes.ok) {
      throw new Error(`Authentication failed: ${JSON.stringify(authData)}`);
    }

    const idToken = authData.idToken;
    console.log('✔ Authenticated. Exchanging ID Token for Session Cookie...');

    // 2. Obtain session cookie from local server
    const loginRes = await fetch('http://127.0.0.1:3000/sessionLogin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });

    if (!loginRes.ok) {
      throw new Error(`Session login endpoint rejected token with status: ${loginRes.status}`);
    }

    // Extract cookie
    const setCookieHeader = loginRes.headers.get('set-cookie');
    if (!setCookieHeader) {
      throw new Error('No Set-Cookie headers received from sessionLogin.');
    }
    
    const cookie = setCookieHeader.split(';')[0];
    console.log('✔ Session cookie retrieved successfully.');

    // 3. Test GET /teacher/dashboard
    console.log('\n2. Accessing GET /teacher/dashboard...');
    const dashRes = await fetch('http://127.0.0.1:3000/teacher/dashboard', {
      headers: { 'Cookie': cookie }
    });
    console.log(`Response status: ${dashRes.status}`);
    if (!dashRes.ok) {
      throw new Error(`Failed to load teacher dashboard. Code: ${dashRes.status}`);
    }
    console.log('✔ Teacher Dashboard loaded successfully.');

    // 4. Test GET /teacher/events
    console.log('\n3. Accessing GET /teacher/events...');
    const eventsRes = await fetch('http://127.0.0.1:3000/teacher/events', {
      headers: { 'Cookie': cookie }
    });
    console.log(`Response status: ${eventsRes.status}`);
    if (!eventsRes.ok) {
      throw new Error(`Failed to load events manager page. Code: ${eventsRes.status}`);
    }
    console.log('✔ Events Manager console loaded successfully.');

    // 5. Test GET /teacher/certificates
    console.log('\n4. Accessing GET /teacher/certificates...');
    const certsRes = await fetch('http://127.0.0.1:3000/teacher/certificates', {
      headers: { 'Cookie': cookie }
    });
    console.log(`Response status: ${certsRes.status}`);
    if (!certsRes.ok) {
      throw new Error(`Failed to load certificate registry page. Code: ${certsRes.status}`);
    }
    console.log('✔ Certificate Registry manager loaded successfully.');

    console.log('\n--- ALL TEACHER FLOWS SIMULATED SUCCESSFULLY ---');
  } catch (error) {
    console.error('\n❌ QA FLOW ABORTED:', error);
    process.exit(1);
  }
}

runTeacherQa();
