import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, writeBatch } from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATASET_PATH = path.resolve(__dirname, 'public/data/most_repeated_questions_dataset.json');

const API_KEY = 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI';
const PROJECT_ID = 'skillverse-45dfc';

async function main() {
  console.log('--- MOST REPEATED QUESTIONS FIRESTORE INGESTION ---');
  if (!fs.existsSync(DATASET_PATH)) {
    throw new Error('Dataset file not found at: ' + DATASET_PATH);
  }

  const raw = fs.readFileSync(DATASET_PATH, 'utf-8');
  const data = JSON.parse(raw);
  console.log(`✓ Master dataset loaded: ${data.questions?.length} questions across ${data.tests?.length} numbered tests.`);

  const app = initializeApp({
    apiKey: API_KEY,
    authDomain: `${PROJECT_ID}.firebaseapp.com`,
    projectId: PROJECT_ID,
  });
  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log('Authenticating with Firebase Auth...');
  let user;
  try {
    const cred = await signInWithEmailAndPassword(auth, 'student.user@skillverse.edu', 'SkillVerse2026!');
    user = cred.user;
    console.log('✓ Signed in UID:', user.uid);
  } catch (e) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, 'student.user@skillverse.edu', 'SkillVerse2026!');
      user = cred.user;
      console.log('✓ Created & signed in UID:', user.uid);
    } catch (e2) {
      console.error('Auth error:', e2.message);
    }
  }

  console.log('\nTesting write permissions on Firestore collection "aptitudeTests"...');
  try {
    await setDoc(doc(db, 'aptitudeTests', data.tests[0].id), data.tests[0], { merge: true });
    console.log('✓ Write permission confirmed! Ingesting all 20 tests and 300 questions...');
  } catch (err) {
    console.error('\n✗ FIRESTORE WRITE REJECTED BY CLOUD RULES:');
    console.error(`  Code: ${err.code}`);
    console.error(`  Message: ${err.message}`);
    console.log('\n[ACTION REQUIRED]: Ensure firestore.rules are published in Firebase Console (https://console.firebase.google.com/project/skillverse-45dfc/firestore/rules).');
    process.exit(1);
  }

  // 1. Ingest Tests
  console.log('\n[1/3] Ingesting 20 Numbered Tests...');
  let batch = writeBatch(db);
  let batchCount = 0;
  for (const test of data.tests) {
    batch.set(doc(db, 'aptitudeTests', test.id), test, { merge: true });
    batchCount++;
  }
  await batch.commit();
  console.log(`✓ Committed ${batchCount} tests to "aptitudeTests".`);

  // 2. Ingest Questions (in batches of 250)
  console.log('\n[2/3] Ingesting 300 Questions...');
  batch = writeBatch(db);
  batchCount = 0;
  let totalQs = 0;
  for (const q of data.questions) {
    batch.set(doc(db, 'aptitudeQuestions', q.id), q, { merge: true });
    batchCount++;
    totalQs++;
    if (batchCount >= 250) {
      await batch.commit();
      console.log(`✓ Committed batch of ${batchCount} questions...`);
      batch = writeBatch(db);
      batchCount = 0;
    }
  }
  if (batchCount > 0) {
    await batch.commit();
    console.log(`✓ Committed final batch of ${batchCount} questions.`);
  }

  // 3. Ingest Answer Keys
  console.log('\n[3/3] Ingesting 300 Answer Keys...');
  batch = writeBatch(db);
  batchCount = 0;
  for (const ak of data.answerKeys) {
    batch.set(doc(db, 'aptitudeAnswerKeys', ak.id), ak, { merge: true });
    batchCount++;
    if (batchCount >= 250) {
      await batch.commit();
      console.log(`✓ Committed batch of ${batchCount} answer keys...`);
      batch = writeBatch(db);
      batchCount = 0;
    }
  }
  if (batchCount > 0) {
    await batch.commit();
    console.log(`✓ Committed final batch of ${batchCount} answer keys.`);
  }

  console.log('\n======================================================');
  console.log('✓ ALL 20 TESTS AND 300 QUESTIONS IMPORTED TO FIRESTORE!');
  console.log('======================================================\n');
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal import error:', err);
  process.exit(1);
});
