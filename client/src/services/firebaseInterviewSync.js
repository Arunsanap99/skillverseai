import { getDb, getRtdb, auth } from './firebase';
import { interviewService } from './interviewService';

const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);

const isSyntheticId = (id) =>
  typeof id === 'string' && (id.startsWith('intv_bench_') || id.startsWith('intv_demo_'));

/**
 * Save completed interview session & evaluation report to Firebase
 * Stored in both Cloud Firestore and Realtime Database for high reliability.
 */
export const saveInterviewToFirebase = async (report, userId = 'guest') => {
  if (!report || !report.interviewId) return;

  const authUid = auth?.currentUser?.uid || null;
  const currentUserId = authUid || userId || 'guest';
  const docId = `${currentUserId}_${report.interviewId}`;

  const payload = {
    ...report,
    userId: currentUserId,
    lastSyncedAt: new Date().toISOString(),
  };

  if (!authUid) {
    return payload;
  }

  // 1. Persist to Cloud Firestore
  try {
    const [db, { doc, setDoc }] = await loadFs();
    const firestoreRef = doc(db, 'interview_sessions', docId);
    await setDoc(firestoreRef, payload, { merge: true });
  } catch (err) {
    console.warn('Firestore interview report sync notice:', err.message);
  }

  // 2. Persist to Realtime Database (lazily loaded)
  try {
    const [rtdb, { ref, set: setRtdb }] = await Promise.all([getRtdb(), import('firebase/database')]);
    const rtdbRef = ref(rtdb, `interview_sessions/${authUid}/${report.interviewId}`);
    await setRtdb(rtdbRef, payload);
  } catch (err) {
    console.warn('RTDB interview report sync notice:', err.message);
  }

  return payload;
};

/**
 * Sync Universal Ingested Technical Interview Dataset to Cloud Firestore
 * Safely writes in chunks of 400 items to respect Firestore batch limits.
 */
export const syncUniversalDatasetToFirestore = async (questions = [], sources = [], roles = []) => {
  const [db, { doc, setDoc, writeBatch }] = await loadFs();
  if (!db) return { success: false, message: 'Firestore not initialized' };

  try {
    // 1. Write Sources to interviewSources
    if (sources && sources.length > 0) {
      const sourceBatch = writeBatch(db);
      for (const s of sources) {
        const sRef = doc(db, 'interviewSources', s.sourceId || s.id);
        sourceBatch.set(sRef, {
          ...s,
          lastSyncedAt: new Date().toISOString(),
        }, { merge: true });
      }
      await sourceBatch.commit();
    }

    // 2. Write Roles to interviewRoles
    if (roles && roles.length > 0) {
      const roleBatch = writeBatch(db);
      for (const r of roles) {
        const rRef = doc(db, 'interviewRoles', r.roleId);
        roleBatch.set(rRef, {
          ...r,
          lastSyncedAt: new Date().toISOString(),
        }, { merge: true });
      }
      await roleBatch.commit();
    }

    // 3. Write Questions in chunks of 400 (under Firestore's 500 limit)
    const BATCH_SIZE = 400;
    for (let i = 0; i < questions.length; i += BATCH_SIZE) {
      const chunk = questions.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(db);
      for (const q of chunk) {
        const qRef = doc(db, 'interviewQuestions', q.questionId);
        batch.set(qRef, {
          ...q,
          lastSyncedAt: new Date().toISOString(),
        }, { merge: true });
      }
      await batch.commit();
    }

    // 4. Record Import Audit in interviewImports
    const importId = `import_${Date.now()}`;
    const importRef = doc(db, 'interviewImports', importId);
    await setDoc(importRef, {
      importId,
      timestamp: new Date().toISOString(),
      totalQuestions: questions.length,
      totalSources: sources.length,
      totalRoles: roles.length,
      status: 'committed_to_firestore',
    });

    return {
      success: true,
      importId,
      totalQuestions: questions.length,
    };
  } catch (error) {
    console.error('Error syncing universal dataset to Firestore:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Sync all interview knowledge base data (blueprints, questions, coding challenges) to Firebase
 */
export const syncAllDataToFirebase = async () => {
  try {
    const [blueprintsData, datasetData] = await Promise.all([
      interviewService.getBlueprints(),
      interviewService.getDatasetsSummary(),
    ]);

    if (!datasetData && !blueprintsData) {
      return { success: false, skipped: true };
    }

    const payload = {
      updatedAt: new Date().toISOString(),
      blueprints: blueprintsData?.companies || [],
      repositoriesCount: datasetData?.repositoriesCount || 0,
      repositories: datasetData?.repositories || [],
      categoriesCount: datasetData?.categoriesCount || {},
      totalQuestions: datasetData?.totalQuestions || 0,
    };

    // 1. Write master data to Cloud Firestore
    try {
      const [db, { doc, setDoc }] = await loadFs();
      const kbRef = doc(db, 'interview_knowledge_base', 'master_dataset');
      await setDoc(kbRef, payload, { merge: true });
    } catch (err) {
      console.warn('Firestore knowledge base sync notice:', err.message);
    }

    // 2. Write to Firebase Realtime Database (lazily loaded)
    try {
      const [rtdb, { ref, set: setRtdb }] = await Promise.all([getRtdb(), import('firebase/database')]);
      const rtdbRef = ref(rtdb, 'interview_knowledge_base');
      await setRtdb(rtdbRef, payload);
    } catch (err) {
      console.warn('RTDB knowledge base sync notice:', err.message);
    }

    return { success: true, payload };
  } catch (error) {
    console.warn('Firebase interview data sync error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Load user interview history from Firebase (Firestore interview_sessions + RTDB fallback)
 */
export const loadInterviewHistoryFromFirebase = async (userId = null) => {
  const authUid = auth?.currentUser?.uid || null;
  if (!authUid || (userId && userId !== authUid)) return [];
  const currentUserId = authUid;

  const collected = new Map();

  // 1. Query Firestore interview_sessions collection for this user
  try {
    const [db, { collection, query, where, getDocs }] = await loadFs();
    if (db) {
      const sessionsRef = collection(db, 'interview_sessions');
      const q = query(sessionsRef, where('userId', '==', currentUserId));
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const item = d.data();
        if (item?.interviewId && !isSyntheticId(item.interviewId)) {
          collected.set(item.interviewId, item);
        }
      });
    }
  } catch (err) {
    console.warn('Firestore interview_sessions read notice:', err.message);
  }

  // 2. Supplement from Realtime Database (lazily loaded)
  try {
    const [rtdb, { ref, get: getRtdb }] = await Promise.all([getRtdb(), import('firebase/database')]);
    if (rtdb) {
      const rtdbRef = ref(rtdb, `interview_sessions/${currentUserId}`);
      const snap = await getRtdb(rtdbRef);
      if (snap.exists()) {
        const val = snap.val();
        Object.values(val || {}).forEach((item) => {
          if (item?.interviewId && !isSyntheticId(item.interviewId) && !collected.has(item.interviewId)) {
            collected.set(item.interviewId, item);
          }
        });
      }
    }
  } catch (err) {
    console.warn('RTDB read notice:', err.message);
  }

  return Array.from(collected.values()).sort(
    (a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime()
  );
};

