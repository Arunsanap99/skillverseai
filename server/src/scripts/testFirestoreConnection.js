const API_KEY = 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI';
const PROJECT_ID = 'skillverse-45dfc';

async function testAuthConnection() {
  console.log('Testing Firebase Auth + Firestore REST with token...');
  try {
    const email = `admin_test_${Date.now()}@skillverse.edu`;
    const password = `SkillVerse_${Date.now()}!`;
    const authRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );
    const authData = await authRes.json();
    if (!authRes.ok) {
      console.error('Auth failed:', authData);
      return;
    }
    console.log('✓ Auth succeeded, UID:', authData.localId);
    const idToken = authData.idToken;

    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/aptitudeCategories?key=${API_KEY}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    console.log('Firestore GET status with auth token:', res.status, res.statusText);
    const body = await res.json();
    console.log('Body preview:', JSON.stringify(body).slice(0, 150));
  } catch (err) {
    console.error('Error:', err);
  }
}

testAuthConnection();
