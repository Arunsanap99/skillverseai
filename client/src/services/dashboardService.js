/**
 * SkillVerse AI — Real-time Dashboard Service
 *
 * Aggregates real user progress across Firebase (coding_progress, aptitudeAttempts,
 * dashboards), saved recruitment opportunities, and user-created tasks/events.
 * Never seeds fabricated metrics, fake tasks, or dummy events.
 */

import { db, rtdb, auth } from './firebase';
import { doc, onSnapshot, setDoc, getDoc, collection, getDocs } from 'firebase/firestore';
import { ref, set as setRtdb } from 'firebase/database';
import { recruitmentService } from './recruitmentService';

const getStorageKey = (userId) => {
  const uid = userId || auth.currentUser?.uid || sessionStorage.getItem('skillverse_demo_role') || 'guest_student';
  return `skillverse_realtime_dashboard_v2_${uid}`;
};

const EMPTY_WEEKLY_ANALYTICS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
  day,
  studyHours: 0,
  dsaProblems: 0,
  assessmentScore: 0,
}));

export const getInitialDashboardData = () => ({
  version: 2,
  lastUpdated: new Date().toISOString(),
  streak: {
    current: 0,
    lastActiveDate: new Date().toISOString().split('T')[0],
  },
  metrics: {
    dsaSolved: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    assessmentAvgScore: 0,
    benchmarksPassed: 0,
    activeApplications: 0,
    shortlistedApplications: 0,
  },
  tasks: [],
  milestones: [
    {
      id: 'milestone-dsa',
      title: 'DSA Mastery',
      status: 'upcoming',
      progress: 0,
      topicsCovered: '0 Problems Solved',
      icon: 'Binary',
    },
    {
      id: 'milestone-aptitude',
      title: 'Aptitude & Reasoning',
      status: 'upcoming',
      progress: 0,
      topicsCovered: '0 Tests Completed',
      icon: 'Globe',
    },
    {
      id: 'milestone-recruitment',
      title: 'Career & Applications',
      status: 'upcoming',
      progress: 0,
      topicsCovered: '0 Saved Roles',
      icon: 'Building2',
    },
  ],
  analytics: EMPTY_WEEKLY_ANALYTICS,
  activities: [],
  events: [],
});

export const loadCachedDashboardData = (userId = null) => {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 2) return parsed;
    }
  } catch (err) {
    console.warn('Failed to parse local dashboard cache:', err);
  }
  return null;
};

export const saveCachedDashboardData = (data, userId = null) => {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to save to local dashboard cache:', err);
  }
};

/**
 * Compute real metrics from Firestore coding_progress, aptitudeAttempts, and saved recruitment jobs.
 */
export const hydrateRealDashboardData = async (userId, currentData) => {
  const uid = userId || auth.currentUser?.uid;
  const base = currentData || loadCachedDashboardData(uid) || getInitialDashboardData();

  let dsaSolved = base.metrics?.dsaSolved || 0;
  let easySolved = base.metrics?.easySolved || 0;
  let mediumSolved = base.metrics?.mediumSolved || 0;
  let hardSolved = base.metrics?.hardSolved || 0;
  let assessmentAvgScore = base.metrics?.assessmentAvgScore || 0;
  let benchmarksPassed = base.metrics?.benchmarksPassed || 0;
  let activeApplications = base.metrics?.activeApplications || 0;
  const recentActivities = [...(base.activities || [])];

  try {
    const saved = await recruitmentService.getSavedJobs();
    if (Array.isArray(saved)) {
      activeApplications = saved.length;
    }
  } catch {
    // keep existing
  }

  if (uid && !String(uid).startsWith('usr_') && !String(uid).startsWith('guest')) {
    try {
      const codingSnap = await getDoc(doc(db, 'coding_progress', uid));
      if (codingSnap.exists()) {
        const cData = codingSnap.data() || {};
        const solvedList = Array.isArray(cData.solvedIds) ? cData.solvedIds : Array.isArray(cData.solved) ? cData.solved : [];
        dsaSolved = Number(cData.totalSolved ?? solvedList.length ?? dsaSolved);
        easySolved = Number(cData.easySolved ?? easySolved);
        mediumSolved = Number(cData.mediumSolved ?? mediumSolved);
        hardSolved = Number(cData.hardSolved ?? hardSolved);
      }
    } catch {
      // Firestore unavailable or rules restricted
    }

    try {
      const attSnap = await getDocs(collection(db, 'users', uid, 'aptitudeAttempts'));
      if (!attSnap.empty) {
        const scores = [];
        attSnap.forEach((d) => {
          const v = d.data();
          const pct = Number(v?.percentage ?? v?.scorePercent ?? v?.score);
          if (!Number.isNaN(pct)) scores.push(pct);
        });
        if (scores.length > 0) {
          benchmarksPassed = scores.length;
          assessmentAvgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
        }
      }
    } catch {
      // Firestore unavailable
    }
  }

  const dsaPct = Math.min(100, Math.round((dsaSolved / 150) * 100));
  const aptPct = Math.min(100, Math.round((benchmarksPassed / 10) * 100));
  const recPct = Math.min(100, Math.round((activeApplications / 10) * 100));

  const next = {
    ...base,
    version: 2,
    lastUpdated: new Date().toISOString(),
    metrics: {
      ...base.metrics,
      dsaSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      assessmentAvgScore,
      benchmarksPassed,
      activeApplications,
    },
    milestones: [
      {
        id: 'milestone-dsa',
        title: 'DSA Mastery',
        status: dsaPct >= 100 ? 'completed' : dsaSolved > 0 ? 'in-progress' : 'upcoming',
        progress: dsaPct,
        topicsCovered: `${dsaSolved} Problems Solved`,
        icon: 'Binary',
      },
      {
        id: 'milestone-aptitude',
        title: 'Aptitude & Reasoning',
        status: aptPct >= 100 ? 'completed' : benchmarksPassed > 0 ? 'in-progress' : 'upcoming',
        progress: aptPct,
        topicsCovered: `${benchmarksPassed} Tests Completed`,
        icon: 'Globe',
      },
      {
        id: 'milestone-recruitment',
        title: 'Career & Applications',
        status: recPct >= 100 ? 'completed' : activeApplications > 0 ? 'in-progress' : 'upcoming',
        progress: recPct,
        topicsCovered: `${activeApplications} Saved Roles`,
        icon: 'Building2',
      },
    ],
    activities: recentActivities,
  };

  saveCachedDashboardData(next, uid);
  return next;
};

export const subscribeToRealtimeDashboard = (userId, onUpdate) => {
  const uid = userId || auth.currentUser?.uid || 'guest_student';

  const cached = loadCachedDashboardData(uid);
  const initial = cached || getInitialDashboardData();
  if (!cached) saveCachedDashboardData(initial, uid);
  onUpdate(initial);

  hydrateRealDashboardData(uid, initial).then((hydrated) => {
    onUpdate(hydrated);
  });

  let unsubscribeFirestore = null;
  try {
    const docRef = doc(db, 'dashboards', uid);
    unsubscribeFirestore = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const cloudData = { ...getInitialDashboardData(), ...snapshot.data(), version: 2 };
          saveCachedDashboardData(cloudData, uid);
          onUpdate(cloudData);
        }
      },
      () => {}
    );
  } catch {
    // Silent fallback
  }

  return () => {
    if (typeof unsubscribeFirestore === 'function') {
      unsubscribeFirestore();
    }
  };
};

export const syncDashboardData = async (userId, updatedData) => {
  const uid = userId || auth.currentUser?.uid || 'guest_student';
  const payload = {
    ...updatedData,
    version: 2,
    lastUpdated: new Date().toISOString(),
  };

  saveCachedDashboardData(payload, uid);

  try {
    const docRef = doc(db, 'dashboards', uid);
    await setDoc(docRef, payload, { merge: true });
  } catch {
    try {
      const rtdbRef = ref(rtdb, `dashboards/${uid}`);
      await setRtdb(rtdbRef, payload);
    } catch {
      // Persisted in UID-scoped local cache
    }
  }

  return payload;
};
