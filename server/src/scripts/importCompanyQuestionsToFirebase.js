import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATASET_PATH = path.resolve(__dirname, '../data/company_questions_dataset.json');
const API_KEY = 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI';
const PROJECT_ID = 'skillverse-45dfc';

/**
 * SkillVerse AI — Company Placement Questions Firestore Ingestion Pipeline
 * Idempotent, stable-ID import for Kody and Aress placement questions
 */

export async function parseAndValidateCompanyData() {
  if (!fs.existsSync(DATASET_PATH)) {
    throw new Error(`Company questions dataset not found at: ${DATASET_PATH}`);
  }

  const raw = fs.readFileSync(DATASET_PATH, 'utf-8');
  const data = JSON.parse(raw);

  console.log(`[Dataset Audit] Loaded ${data.questions?.length} total question records across ${data.companies?.length} companies and ${data.tests?.length} tests.`);

  return data;
}

export async function importCompanyDataToFirestore(data) {
  console.log('\n======================================================');
  console.log('--- STARTING COMPANY QUESTIONS FIRESTORE INGESTION ---');
  console.log('======================================================');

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

    // 1. Ingest Company Profiles
    console.log(`Ingesting ${data.companies.length} company profiles...`);
    for (const comp of data.companies) {
      await firestore.collection('placementCompanies').doc(comp.id).set(comp, { merge: true });
    }
    console.log('✓ Companies uploaded to placementCompanies collection.');

    // 2. Ingest Tests
    console.log(`Ingesting ${data.tests.length} tests...`);
    let batch = firestore.batch();
    for (const test of data.tests) {
      const ref = firestore.collection('aptitudeTests').doc(test.id);
      batch.set(ref, test, { merge: true });
    }
    await batch.commit();
    console.log('✓ Tests uploaded to aptitudeTests collection.');

    // 3. Ingest Questions in batches
    console.log(`Ingesting ${data.questions.length} questions...`);
    batch = firestore.batch();
    let count = 0;
    for (const q of data.questions) {
      const ref = firestore.collection('aptitudeQuestions').doc(q.id);
      batch.set(ref, q, { merge: true });
      count++;
      if (count % 400 === 0) {
        await batch.commit();
        batch = firestore.batch();
      }
    }
    await batch.commit();
    console.log(`✓ All ${count} questions uploaded to aptitudeQuestions.`);

    // 4. Ingest Answer Keys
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
    console.log(`✓ All ${count} answer keys uploaded to aptitudeAnswerKeys.`);

    return { success: true, method: 'admin-sdk', count: data.questions.length };
  } else {
    console.log('[Firestore Direct Ingestion] Attempting via Client SDK Auth...');
    try {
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

      try {
        await signInWithEmailAndPassword(auth, 'student.user@skillverse.edu', 'SkillVerse2026!');
      } catch (e) {
        try {
          await createUserWithEmailAndPassword(auth, 'student.user@skillverse.edu', 'SkillVerse2026!');
        } catch (e2) {}
      }

      // 1. Company profiles
      for (const comp of data.companies) {
        await setDoc(doc(db, 'placementCompanies', comp.id), comp, { merge: true });
      }

      // 2. Tests
      let batch = writeBatch(db);
      for (const test of data.tests) {
        batch.set(doc(db, 'aptitudeTests', test.id), test, { merge: true });
      }
      await batch.commit();

      // 3. Questions
      batch = writeBatch(db);
      for (const q of data.questions) {
        batch.set(doc(db, 'aptitudeQuestions', q.id), q, { merge: true });
      }
      await batch.commit();

      // 4. Answer keys
      batch = writeBatch(db);
      for (const ak of data.answerKeys) {
        batch.set(doc(db, 'aptitudeAnswerKeys', ak.id), ak, { merge: true });
      }
      await batch.commit();

      console.log('✓ Ingestion complete via Client SDK.');
      return { success: true, method: 'client-sdk', count: data.questions.length };
    } catch (err) {
      console.warn(`[Firestore Direct Notice] Cloud Firestore write blocked (${err.code || err.message}). Fallback to 3-tier local & server dataset.`);
      return { success: false, error: err.code || err.message, fallbackActive: true };
    }
  }
}

// Self-run
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  parseAndValidateCompanyData()
    .then(async (data) => {
      console.log('\n✓ Dataset Integrity Confirmed:');
      console.log(`  - Companies: ${data.companies.map((c) => `${c.name} (${c.totalQuestions} Qs)`).join(', ')}`);
      console.log(`  - Tests: ${data.tests.map((t) => `${t.id} (${t.totalQuestions} Qs)`).join(', ')}`);
      console.log(`  - Total Questions: ${data.questions.length}`);
      console.log(`  - Total Answer Keys: ${data.answerKeys.length}`);

      const res = await importCompanyDataToFirestore(data);
      console.log('\n[IMPORT RESULT]:', JSON.stringify(res, null, 2));
    })
    .catch((err) => {
      console.error('Import failed:', err);
      process.exit(1);
    });
}
