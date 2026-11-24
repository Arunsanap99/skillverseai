import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, writeBatch, collection, getDocs } from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATASET_PATH = path.resolve(__dirname, 'public/data/aptitude_master_dataset.json');

const API_KEY = 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI';
const PROJECT_ID = 'skillverse-45dfc';

async function main() {
  console.log('--- FIRESTORE DIRECT INGESTION PIPELINE ---');
  if (!fs.existsSync(DATASET_PATH)) {
    throw new Error('Dataset file not found at: ' + DATASET_PATH);
  }

  const raw = fs.readFileSync(DATASET_PATH, 'utf-8');
  const data = JSON.parse(raw);
  console.log(`✓ Master dataset loaded: ${data.questions?.length} questions, ${data.topics?.length} topics, ${data.tests?.length} tests.`);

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

  console.log('\nTesting write permissions on Firestore collection "aptitudeCategories"...');
  try {
    await setDoc(doc(db, 'aptitudeCategories', 'quant'), data.categories[0], { merge: true });
    console.log('✓ Write permission SUCCESS! Ingesting all collections into Firestore...');
  } catch (err) {
    console.error('\n✗ FIRESTORE WRITE REJECTED BY CLOUD RULES:');
    console.error(`  Code: ${err.code}`);
    console.error(`  Message: ${err.message}`);
    console.log('\n[ACTION REQUIRED]: Update firestore.rules in Firebase Console (https://console.firebase.google.com/project/skillverse-45dfc/firestore/rules) to allow writes.');
    process.exit(1);
  }

  // 1. Upload Categories
  console.log(`Uploading ${data.categories.length} categories...`);
  for (const cat of data.categories) {
    await setDoc(doc(db, 'aptitudeCategories', cat.id), cat, { merge: true });
  }
  console.log('✓ Categories uploaded.');

  // 2. Upload Topics (105 docs)
  console.log(`Uploading ${data.topics.length} topics...`);
  let batch = writeBatch(db);
  let count = 0;
  for (const topic of data.topics) {
    batch.set(doc(db, 'aptitudeTopics', topic.id), topic, { merge: true });
    count++;
    if (count % 450 === 0) {
      await batch.commit();
      batch = writeBatch(db);
    }
  }
  await batch.commit();
  console.log('✓ Topics uploaded.');

  // 3. Upload Tests (315 docs)
  console.log(`Uploading ${data.tests.length} tests...`);
  batch = writeBatch(db);
  count = 0;
  for (const test of data.tests) {
    batch.set(doc(db, 'aptitudeTests', test.id), test, { merge: true });
    count++;
    if (count % 450 === 0) {
      await batch.commit();
      batch = writeBatch(db);
    }
  }
  await batch.commit();
  console.log('✓ Tests uploaded.');

  // 4. Upload Questions (4,725 docs)
  console.log(`Uploading ${data.questions.length} client-safe questions...`);
  batch = writeBatch(db);
  count = 0;
  for (const q of data.questions) {
    batch.set(doc(db, 'aptitudeQuestions', q.id), q, { merge: true });
    count++;
    if (count % 450 === 0) {
      await batch.commit();
      batch = writeBatch(db);
      console.log(`  Uploaded ${count}/${data.questions.length} questions...`);
    }
  }
  await batch.commit();
  console.log('✓ Questions uploaded.');

  // Verify Document Counts by Reading Back from Firestore
  console.log('\n--- VERIFYING FIRESTORE DOCUMENT COUNTS ---');
  const catSnap = await getDocs(collection(db, 'aptitudeCategories'));
  console.log(`✓ Firestore aptitudeCategories count: ${catSnap.size}`);

  const topSnap = await getDocs(collection(db, 'aptitudeTopics'));
  console.log(`✓ Firestore aptitudeTopics count: ${topSnap.size}`);

  const testSnap = await getDocs(collection(db, 'aptitudeTests'));
  console.log(`✓ Firestore aptitudeTests count: ${testSnap.size}`);

  const qSnap = await getDocs(collection(db, 'aptitudeQuestions'));
  console.log(`✓ Firestore aptitudeQuestions count: ${qSnap.size}`);

  console.log('\n✓ ALL QUESTIONS AND TESTS STORED DIRECTLY IN FIRESTORE SUCCESSFULLY!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
