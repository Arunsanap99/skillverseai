import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI',
  authDomain: 'skillverse-45dfc.firebaseapp.com',
  projectId: 'skillverse-45dfc',
};

async function checkCollections() {
  console.log('Verifying Firebase Project:', firebaseConfig.projectId);
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  const collectionsToCheck = [
    'interviewQuestions',
    'interview_questions',
    'interviewSources',
    'interview_sources',
    'interviewRoles',
    'interview_roles',
    'interviewImports',
    'interview_imports',
    'interview_knowledge_base',
    'interviewSessions',
    'interview_sessions',
  ];

  const results = {};
  for (const colName of collectionsToCheck) {
    try {
      const snap = await getDocs(collection(db, colName));
      results[colName] = {
        count: snap.size,
        docs: snap.docs.slice(0, 5).map(d => d.id),
      };
      console.log(`- Collection [${colName}]: ${snap.size} documents`);
    } catch (e) {
      results[colName] = { error: e.message };
      console.log(`- Collection [${colName}]: Error: ${e.message}`);
    }
  }

  return results;
}

checkCollections().catch(console.error);
