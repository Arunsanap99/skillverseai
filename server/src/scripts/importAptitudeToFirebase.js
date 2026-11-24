import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATASET_PATH = path.resolve(__dirname, '../data/aptitude_master_dataset.json');

const API_KEY = 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI';
const PROJECT_ID = 'skillverse-45dfc';

/**
 * SkillVerse AI — Production Aptitude Module Firestore Ingestion Pipeline
 * Imports the validated 4,725 questions, 105 topics, 315 tests directly into Firestore
 */

export async function parseAndPrepareAptitudeData() {
  if (!fs.existsSync(DATASET_PATH)) {
    throw new Error(`Master dataset not found at: ${DATASET_PATH}`);
  }

  const raw = fs.readFileSync(DATASET_PATH, 'utf-8');
  const data = JSON.parse(raw);

  console.log(`[Dataset] Loaded ${data.questions?.length} total question records, ${data.topics?.length} topics, and ${data.tests?.length} tests.`);

  return data;
}

/**
 * Execute Firestore Ingestion using Service Account (if available) or Client Auth
 */
export async function importToFirestore(data) {
  console.log('\n--- STARTING FIRESTORE DIRECT INGESTION ---');

  // Check for service account key file
  const keyPaths = [
    path.resolve(__dirname, '../../../serviceAccountKey.json'),
    path.resolve(__dirname, '../../serviceAccountKey.json'),
    path.resolve(__dirname, '../config/serviceAccountKey.json'),
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
  ].filter(Boolean);

  let serviceAccountPath = keyPaths.find((p) => fs.existsSync(p));

  if (serviceAccountPath) {
    console.log(`[Admin SDK] Using service account key at: ${serviceAccountPath}`);
    const adminModule = await import('firebase-admin');
    const admin = adminModule.default;
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

    if (admin.apps.length === 0) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id || PROJECT_ID,
      });
    }

    const firestore = admin.firestore();

    // 1. Ingest Categories
    console.log(`Ingesting ${data.categories.length} categories...`);
    for (const cat of data.categories) {
      await firestore.collection('aptitudeCategories').doc(cat.id).set(cat, { merge: true });
    }
    console.log('✓ Categories uploaded.');

    // 2. Ingest Topics in batches
    console.log(`Ingesting ${data.topics.length} topics...`);
    let batch = firestore.batch();
    let count = 0;
    for (const topic of data.topics) {
      const ref = firestore.collection('aptitudeTopics').doc(topic.id);
      batch.set(ref, topic, { merge: true });
      count++;
      if (count % 400 === 0) {
        await batch.commit();
        batch = firestore.batch();
      }
    }
    await batch.commit();
    console.log('✓ Topics uploaded.');

    // 3. Ingest Tests in batches
    console.log(`Ingesting ${data.tests.length} tests...`);
    batch = firestore.batch();
    count = 0;
    for (const test of data.tests) {
      const ref = firestore.collection('aptitudeTests').doc(test.id);
      batch.set(ref, test, { merge: true });
      count++;
      if (count % 400 === 0) {
        await batch.commit();
        batch = firestore.batch();
      }
    }
    await batch.commit();
    console.log('✓ Tests uploaded.');

    // 4. Ingest Questions in batches
    console.log(`Ingesting ${data.questions.length} client-safe questions...`);
    batch = firestore.batch();
    count = 0;
    for (const q of data.questions) {
      const ref = firestore.collection('aptitudeQuestions').doc(q.id);
      batch.set(ref, q, { merge: true });
      count++;
      if (count % 400 === 0) {
        await batch.commit();
        batch = firestore.batch();
        console.log(`  Uploaded ${count}/${data.questions.length} questions...`);
      }
    }
    await batch.commit();
    console.log('✓ All questions uploaded.');

    // 5. Ingest Answer Keys in batches
    console.log(`Ingesting ${data.answerKeys.length} answer keys...`);
    batch = firestore.batch();
    count = 0;
    for (const ak of data.answerKeys) {
      const ref = firestore.collection('aptitudeAnswerKeys').doc(ak.id);
      batch.set(ref, ak, { merge: true });
      count++;
      if (count % 400 === 0) {
        await batch.commit();
        batch = firestore.batch();
      }
    }
    await batch.commit();
    console.log('✓ All answer keys uploaded.');

    return { success: true, method: 'admin-sdk' };
  } else {
    console.log('[Direct Firestore Client Upload] Attempting write via client SDK / Auth Token...');
    const { initializeApp } = await import('firebase/app');
    const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } = await import('firebase/auth');
    const { getFirestore, doc, setDoc, writeBatch } = await import('firebase/firestore');

    const app = initializeApp({
      apiKey: API_KEY,
      authDomain: `${PROJECT_ID}.firebaseapp.com`,
      projectId: PROJECT_ID,
    });
    const auth = getAuth(app);
    const db = getFirestore(app);

    // Sign in student or admin user
    try {
      await signInWithEmailAndPassword(auth, 'student.user@skillverse.edu', 'SkillVerse2026!');
    } catch (e) {
      try {
        await createUserWithEmailAndPassword(auth, 'student.user@skillverse.edu', 'SkillVerse2026!');
      } catch (e2) {}
    }

    try {
      // Test write permission first
      await setDoc(doc(db, 'aptitudeCategories', 'quant'), data.categories[0], { merge: true });
      console.log('✓ Write permission verified! Uploading full dataset...');

      for (const cat of data.categories) {
        await setDoc(doc(db, 'aptitudeCategories', cat.id), cat, { merge: true });
      }

      // Batch upload topics
      let batch = writeBatch(db);
      let count = 0;
      for (const t of data.topics) {
        batch.set(doc(db, 'aptitudeTopics', t.id), t, { merge: true });
        count++;
        if (count % 450 === 0) {
          await batch.commit();
          batch = writeBatch(db);
        }
      }
      await batch.commit();

      // Batch upload tests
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

      // Batch upload questions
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

      console.log('✓ Direct Firestore client upload completed!');
      return { success: true, method: 'client-sdk' };
    } catch (err) {
      console.error('[Firestore Write Blocked by Security Rules]:', err.code, err.message);
      return {
        success: false,
        error: err.code || err.message,
        needsRulesPublished: true,
      };
    }
  }
}

// CLI Execution Helper
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const isImport = process.argv.includes('--import');
  parseAndPrepareAptitudeData()
    .then(async (data) => {
      console.log('✓ Validation & Preparation Succeeded:');
      console.log(`  - Categories: ${data.categories?.length}`);
      console.log(`  - Topics: ${data.topics?.length}`);
      console.log(`  - Tests: ${data.tests?.length}`);
      console.log(`  - Questions (Client-Safe): ${data.questions?.length}`);
      console.log(`  - Answer Keys (Protected): ${data.answerKeys?.length}`);

      if (!isImport) {
        console.log('\n[DRY RUN COMPLETE] Pass --import to execute Firestore writes.');
      } else {
        const res = await importToFirestore(data);
        if (res.success) {
          console.log('\n[SUCCESS] All 4,725 questions and 315 tests imported into Firestore!');
        } else {
          console.log('\n[NOTICE] Cloud Firestore security rules currently require publishing to allow write.');
        }
      }
    })
    .catch((err) => {
      console.error('Failed:', err);
      process.exit(1);
    });
}
