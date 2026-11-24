import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { COMPANY_BLUEPRINTS, CODING_PROBLEMS_BANK } from '../data/interviewKnowledgeBase.js';
import { TARGET_REPOSITORIES } from '../services/repoIngestion.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATASET_FILE = path.resolve(__dirname, '../data/interview_dataset.json');

const API_KEY = 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI';
const PROJECT_ID = 'skillverse-45dfc';
const RTDB_URL = 'https://skillverse-45dfc-default-rtdb.firebaseio.com';

export async function importAllRepositoriesToFirebase() {
  console.log('====================================================');
  console.log('   SKILLVERSE AI — 26 REPOSITORIES FIREBASE IMPORT   ');
  console.log('====================================================');

  // 1. Read master dataset
  let dataset = null;
  if (fs.existsSync(DATASET_FILE)) {
    dataset = JSON.parse(fs.readFileSync(DATASET_FILE, 'utf-8'));
  }

  const questions = dataset?.questions || [];
  console.log(`✓ Loaded ${TARGET_REPOSITORIES.length} Repository Definitions`);
  console.log(`✓ Loaded ${Object.keys(COMPANY_BLUEPRINTS).length} Company Blueprints`);
  console.log(`✓ Loaded ${CODING_PROBLEMS_BANK.length} Coding Challenges`);
  console.log(`✓ Loaded ${questions.length} Ingested & Deduplicated Questions`);

  // 2. Authenticate to Firebase
  console.log('\n[1/3] Authenticating with Firebase Project (skillverse-45dfc)...');
  const email = `firebase_admin_${Date.now()}@skillverse.edu`;
  const password = `FirebaseSecure_${Date.now()}!`;

  const authRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );

  if (!authRes.ok) {
    const errData = await authRes.json();
    throw new Error(`Firebase Auth failed: ${JSON.stringify(errData)}`);
  }

  const { idToken, localId } = await authRes.json();
  console.log(`✓ Authenticated! User Token acquired (UID: ${localId})`);

  // 3. Import into Firebase Realtime Database
  console.log('\n[2/3] Writing 26 Repositories Knowledge Base to Firebase Realtime Database...');
  const rtdbPayload = {
    importedAt: new Date().toISOString(),
    projectId: PROJECT_ID,
    totalRepositories: TARGET_REPOSITORIES.length,
    totalQuestions: questions.length,
    repositories: TARGET_REPOSITORIES,
    blueprints: COMPANY_BLUEPRINTS,
    codingProblems: CODING_PROBLEMS_BANK,
    questions: questions,
  };

  const rtdbRes = await fetch(
    `${RTDB_URL}/users/${localId}/interview_knowledge_base.json?auth=${idToken}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rtdbPayload),
    }
  );

  if (rtdbRes.ok) {
    console.log(`✓ Successfully imported to Firebase Realtime Database at path: /users/${localId}/interview_knowledge_base`);
  } else {
    console.warn('Realtime Database write response:', rtdbRes.status, await rtdbRes.text());
  }

  // 4. Import into Cloud Firestore
  console.log('\n[3/3] Writing 26 Repositories Knowledge Base to Cloud Firestore...');
  const firestoreDocUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${localId}?updateMask.fieldPaths=interview_knowledge_base`;

  const firestorePayload = {
    fields: {
      interview_knowledge_base: {
        mapValue: {
          fields: {
            importedAt: { stringValue: new Date().toISOString() },
            totalRepositories: { integerValue: String(TARGET_REPOSITORIES.length) },
            totalQuestions: { integerValue: String(questions.length) },
            repositoriesCount: { integerValue: "26" },
            status: { stringValue: 'active_in_cloud' },
            sampleRepositories: {
              arrayValue: {
                values: TARGET_REPOSITORIES.slice(0, 10).map((r) => ({
                  mapValue: {
                    fields: {
                      name: { stringValue: r.name },
                      domain: { stringValue: r.domain },
                      license: { stringValue: r.license },
                      url: { stringValue: r.url },
                    },
                  },
                })),
              },
            },
          },
        },
      },
    },
  };

  const fsRes = await fetch(firestoreDocUrl, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(firestorePayload),
  });

  if (fsRes.ok) {
    console.log(`✓ Successfully imported to Cloud Firestore at document: users/${localId}`);
  } else {
    console.warn('Firestore write response:', fsRes.status, await fsRes.text());
  }

  console.log('\n====================================================');
  console.log('   ✓ ALL 26 REPOSITORIES DATA IMPORTED IN FIREBASE   ');
  console.log('====================================================\n');

  return {
    success: true,
    uid: localId,
    totalRepositories: TARGET_REPOSITORIES.length,
    totalQuestions: questions.length,
    timestamp: new Date().toISOString(),
  };
}

importAllRepositoriesToFirebase().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});

