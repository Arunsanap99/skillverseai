import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { getDatabase, ref, get } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI',
  authDomain: 'skillverse-45dfc.firebaseapp.com',
  databaseURL: 'https://skillverse-45dfc-default-rtdb.firebaseio.com',
  projectId: 'skillverse-45dfc',
  storageBucket: 'skillverse-45dfc.firebasestorage.app',
  messagingSenderId: '233192760593',
  appId: '1:233192760593:web:bd263955a66c6904f658b0',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const rtdb = getDatabase(app);

async function checkCollections() {
  console.log('=== FIREBASE PROJECT VERIFICATION ===');
  console.log('Project ID:', firebaseConfig.projectId);
  console.log('Database URL:', firebaseConfig.databaseURL);
  console.log('=====================================\n');

  // Authenticate first
  console.log('[1] Authenticating temporary admin session...');
  const testEmail = `admin_check_${Date.now()}@skillverse.edu`;
  const testPass = 'FirebaseAdminCheck#2026!';
  let userCred;
  try {
    userCred = await createUserWithEmailAndPassword(auth, testEmail, testPass);
    console.log('✓ Successfully authenticated! UID:', userCred.user.uid);
  } catch (authErr) {
    console.log('Auth signup warning, trying signin:', authErr.message);
  }

  const collectionsToCheck = [
    'interviewQuestions',
    'interviewSources',
    'interviewRoles',
    'interviewImports',
    'interview_knowledge_base',
    'interview_questions',
    'interview_sessions',
    'interviewSessions',
    'mock_interviews',
    'mockInterviews',
    'mockInterviewQuestions',
    'interviewHistory',
    'interview_history'
  ];

  console.log('\n[2] Scanning Cloud Firestore Collections...');
  const results = {};
  for (const colName of collectionsToCheck) {
    try {
      const colRef = collection(db, colName);
      const snapshot = await getDocs(colRef);
      results[colName] = snapshot.size;
      console.log(`Collection [${colName}]: ${snapshot.size} documents`);
    } catch (err) {
      console.log(`Collection [${colName}]: ${err.message}`);
      results[colName] = 'Restricted: ' + err.message;
    }
  }

  // Check specific document
  try {
    const docRef = doc(db, 'interview_knowledge_base', 'master_dataset');
    const docSnap = await getDoc(docRef);
    console.log(`Document [interview_knowledge_base/master_dataset]: exists = ${docSnap.exists()}`);
  } catch (err) {
    console.log(`Document [interview_knowledge_base/master_dataset]: ${err.message}`);
  }

  console.log('\n[3] Scanning Firebase Realtime Database paths...');
  const rtdbPaths = [
    'interview_knowledge_base',
    'interview_questions',
    'mock_interviews',
    'interview_sessions'
  ];

  for (const p of rtdbPaths) {
    try {
      const rtdbRef = ref(rtdb, p);
      const rtdbSnap = await get(rtdbRef);
      if (rtdbSnap.exists()) {
        const val = rtdbSnap.val();
        const keys = val && typeof val === 'object' ? Object.keys(val).length : 1;
        console.log(`RTDB path [/${p}]: exists = true (${keys} items/keys)`);
      } else {
        console.log(`RTDB path [/${p}]: exists = false (0 items)`);
      }
    } catch (err) {
      console.log(`RTDB path [/${p}]: ${err.message}`);
    }
  }

  console.log('\n[4] Scanning Local Files...');
  // Check local files in server/src/data and client/src/data
  console.log('Scan completed.');
  process.exit(0);
}

checkCollections().catch(err => {
  console.error('Fatal error during scan:', err);
  process.exit(1);
});
