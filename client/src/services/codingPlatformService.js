/**
 * SkillVerse AI — Real-Time Coding Platform Service
 *
 * Full integration of 3,392+ authentic LeetCode problems across 428 companies & 173 topics
 * extracted from github.com/Arunsanap99/leetcode-company-wise-problems.
 *
 * Real-time Firebase & local storage synchronization.
 */

import { getDb, getRtdb, auth } from './firebase';

const LOCAL_STORAGE_KEY = 'skillverse_realtime_coding_problems_v4';
function currentProgressId() {
  return auth.currentUser?.uid || 'unauthenticated';
}

export const progressKey = (uid) => 'skillverse_coding_user_progress_v4_' + uid;

/**
 * Load cached user progress (solved and bookmarked IDs)
 */
export const loadCachedUserProgress = (uid = currentProgressId()) => {
  try {
    const raw = localStorage.getItem(progressKey(uid));
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Failed to parse cached user progress:', e);
  }
  return { solved: {}, attempting: {}, bookmarked: {} };
};

/**
 * Save user progress to local storage
 */
export const saveCachedUserProgress = (progress, uid = currentProgressId()) => {
  try {
    localStorage.setItem(progressKey(uid), JSON.stringify(progress));
  } catch (e) {
    console.warn('Failed to save cached user progress:', e);
  }
};

/**
 * Fetch full 3,392 problem dataset
 */
export const fetchAllLeetCodeProblems = async () => {
  // Check if already in local storage
  try {
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 500) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to parse local problems cache:', err);
  }

  // Load from local static bundle
  try {
    const res = await fetch('/data/leetcode_problems.json');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        // Cache to local storage
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
          // Quota exceeded guard
        }
        return data;
      }
    }
  } catch (err) {
    console.warn('Failed to fetch /data/leetcode_problems.json:', err);
  }

  return [];
};

/**
 * Subscribe to real-time user progress from Firebase
 */
export const subscribeToRealtimeUserProgress = (userId, onUpdate) => {
  const authUid = auth?.currentUser?.uid || null;
  const resolvedUid = userId || currentProgressId();

  // Provide initial cached progress immediately
  const cached = loadCachedUserProgress(resolvedUid);
  onUpdate(cached);

  if (!authUid || authUid !== resolvedUid) {
    return () => {};
  }

  let unsubscribeFirestore = null;
  let cancelled = false;
  Promise.all([getDb(), import('firebase/firestore')])
    .then(([db, { doc, onSnapshot }]) => {
      if (cancelled) return;
      const docRef = doc(db, 'coding_progress', resolvedUid);
      unsubscribeFirestore = onSnapshot(
        docRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const cloudData = snapshot.data();
            if (cloudData) {
              saveCachedUserProgress(cloudData, resolvedUid);
              onUpdate(cloudData);
            }
          }
        },
        () => {
          // Fallback silently if permissions or offline
        }
      );
    })
    .catch(() => {
      // Silent local fallback
    });

  return () => {
    cancelled = true;
    if (typeof unsubscribeFirestore === 'function') {
      unsubscribeFirestore();
    }
  };
};

/**
 * Sync user progress to Firebase cloud
 */
export const syncUserProgressToCloud = async (userId, progress) => {
  const authUid = auth?.currentUser?.uid || null;
  const resolvedUid = userId || currentProgressId();

  saveCachedUserProgress(progress, resolvedUid);

  if (!authUid || authUid !== resolvedUid) {
    return;
  }

  const payload = {
    ...progress,
    lastUpdated: new Date().toISOString(),
  };

  try {
    const [db, { doc, setDoc }] = await Promise.all([getDb(), import('firebase/firestore')]);
    const docRef = doc(db, 'coding_progress', resolvedUid);
    // Replace doc so deleted keys (e.g. unsolving a problem) are properly purged
    await setDoc(docRef, payload);
  } catch (err) {
    try {
      const [rtdb, { ref, set: setRtdb }] = await Promise.all([getRtdb(), import('firebase/database')]);
      const rtdbRef = ref(rtdb, `coding_progress/${resolvedUid}`);
      await setRtdb(rtdbRef, payload);
    } catch (e) {
      // Local storage persists
    }
  }
};

/**
 * Parse raw CSV string and return clean problem objects
 */
export const parseCSVProblems = (csvString) => {
  if (!csvString || !csvString.trim()) return [];

  const lines = csvString.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const diffIdx = headers.findIndex((h) => h.includes('diff'));
  const titleIdx = headers.findIndex((h) => h.includes('title'));
  const freqIdx = headers.findIndex((h) => h.includes('freq'));
  const accIdx = headers.findIndex((h) => h.includes('accept'));
  const linkIdx = headers.findIndex((h) => h.includes('link') || h.includes('url'));
  const topicsIdx = headers.findIndex((h) => h.includes('topic'));

  const parsed = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // CSV parser handling commas inside quotes
    const cols = [];
    let cur = '';
    let inQuotes = false;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());

    const title = cols[titleIdx >= 0 ? titleIdx : 1] || `Problem ${i}`;
    let difficulty = cols[diffIdx >= 0 ? diffIdx : 0] || 'Medium';
    difficulty =
      difficulty.toUpperCase() === 'EASY'
        ? 'Easy'
        : difficulty.toUpperCase() === 'HARD'
        ? 'Hard'
        : 'Medium';

    const freq = parseFloat(cols[freqIdx >= 0 ? freqIdx : 2]) || 70.0;

    let accRate = cols[accIdx >= 0 ? accIdx : 3] || '50.0%';
    const accNum = parseFloat(accRate);
    if (!isNaN(accNum)) {
      if (accNum < 1) {
        accRate = `${(accNum * 100).toFixed(1)}%`;
      } else if (!accRate.includes('%')) {
        accRate = `${accNum.toFixed(1)}%`;
      }
    }

    const link =
      cols[linkIdx >= 0 ? linkIdx : 4] ||
      `https://leetcode.com/problems/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

    const rawTopics = cols[topicsIdx >= 0 ? topicsIdx : 5] || 'General';
    const topics = rawTopics
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    parsed.push({
      id: 5000 + i,
      title,
      difficulty,
      frequency: freq,
      acceptanceRate: accRate,
      link,
      topics,
      companies: ['Imported'],
      updatedAt: new Date().toISOString(),
    });
  }

  return parsed;
};

