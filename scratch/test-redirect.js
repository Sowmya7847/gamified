const API_KEY = 'AIzaSyAKchV9-hAS-ErZ_ZkolCdY0862dZIu6Rg';

async function testRedirect() {
  try {
    // 1. Sign in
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
    const idToken = authData.idToken;

    // 2. Session Login
    const loginRes = await fetch('http://127.0.0.1:3000/sessionLogin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    const cookie = loginRes.headers.get('set-cookie').split(';')[0];

    // 3. Fetch Dashboard manual redirect
    console.log('Fetching /teacher/dashboard manually...');
    const dashRes = await fetch('http://127.0.0.1:3000/teacher/dashboard', {
      headers: { 'Cookie': cookie },
      redirect: 'manual'
    });

    console.log('Status Code:', dashRes.status);
    console.log('Location Header:', dashRes.headers.get('location'));
    const text = await dashRes.text();
    console.log('Response Preview (500 chars):', text.substring(0, 500));

  } catch (error) {
    console.error('Error:', error);
  }
}

testRedirect();
