/**
 * SkillVerse AI — AI Career Advisor Persistence & Sync Service
 *
 * Persists assessment responses, target preferences, and career roadmap
 * milestones to localStorage and Cloud Firestore (`users/{uid}/careerAdvisor`).
 * Gracefully syncs career target updates to Student Profile without
 * overwriting other student profile data.
 */

import { getDb } from './firebase';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);
import { api } from './api';
import { upsertDailySnapshot } from '../utils/careerPredictiveEngine';
import { createDefaultPersonalization } from '../utils/careerPersonalizationEngine';

const LEGACY_LOCAL_STORAGE_KEY = 'skillverse_career_advisor_data';
const LEGACY_SAVED_PLANS_KEY = 'skillverse_saved_career_plans';

const getAdvisorStorageKey = (userId) =>
  `${LEGACY_LOCAL_STORAGE_KEY}:${userId || 'guest'}`;

const getSavedPlansKey = (userId) =>
  `${LEGACY_SAVED_PLANS_KEY}:${userId || 'guest'}`;

const getSnapshotsKey = (userId) =>
  `skillverse_career_snapshots:${userId || 'guest'}`;

const getPersonalizationKey = (userId) =>
  `skillverse_career_personalization:${userId || 'guest'}`;

/**
 * Generate AI Career Plan via Backend Groq API
 * Falls back safely to Gemini RAG / Grounded Synthesizer on backend
 */
export const generateAICareerPlan = async ({ prompt, preferences = {}, studentProfile = {} }) => {
  const response = await api.post('/career/generate', {
    prompt,
    preferences,
    studentProfile,
  });
  return response.data || response;
};

/**
 * Saved Career Plans LocalStorage Helpers
 */
export const loadSavedPlansLocal = (userId) => {
  try {
    const key = getSavedPlansKey(userId);
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    if (!userId) {
      const legacy = localStorage.getItem(LEGACY_SAVED_PLANS_KEY);
      return legacy ? JSON.parse(legacy) : [];
    }
    return [];
  } catch (err) {
    console.warn('Failed to load saved plans from localStorage:', err);
    return [];
  }
};

export const savePlanLocal = (plan, userId) => {
  try {
    const existing = loadSavedPlansLocal(userId);
    const filtered = existing.filter((p) => p.id !== plan.id);
    const updated = [plan, ...filtered];
    localStorage.setItem(getSavedPlansKey(userId), JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn('Failed to save plan to localStorage:', err);
    return [];
  }
};

export const deleteSavedPlanLocal = (planId, userId) => {
  try {
    const existing = loadSavedPlansLocal(userId);
    const updated = existing.filter((p) => p.id !== planId);
    localStorage.setItem(getSavedPlansKey(userId), JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn('Failed to delete plan from localStorage:', err);
    return [];
  }
};

export const loadCareerAdvisorLocal = (userId) => {
  try {
    const key = getAdvisorStorageKey(userId);
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    if (!userId) {
      const legacy = localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
      return legacy ? JSON.parse(legacy) : null;
    }
    return null;
  } catch (err) {
    console.warn('Failed to load career advisor data from localStorage:', err);
    return null;
  }
};

export const saveCareerAdvisorLocal = (data, userId) => {
  try {
    localStorage.setItem(getAdvisorStorageKey(userId), JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to save career advisor data to localStorage:', err);
  }
};

/**
 * Loads career advisor data from Firestore or local fallback
 */
export const loadCareerAdvisorData = async (userId) => {
  const localData = loadCareerAdvisorLocal(userId);

  if (!userId) {
    return localData || null;
  }

  try {
    const [db, { doc, getDoc }] = await loadFs();
    const userDocRef = doc(db, 'users', userId, 'careerAdvisor', 'settings');
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
      const remoteData = docSnap.data();
      saveCareerAdvisorLocal(remoteData, userId);
      return remoteData;
    }
  } catch (err) {
    console.warn('Firestore career advisor read fallback to local:', err?.message);
  }

  return localData || null;
};

/**
 * Saves career advisor data to both local and Firestore
 */
export const saveCareerAdvisorData = async (userId, data) => {
  saveCareerAdvisorLocal(data, userId);

  if (!userId) {
    return;
  }

  try {
    const [db, { doc, setDoc }] = await loadFs();
    const userDocRef = doc(db, 'users', userId, 'careerAdvisor', 'settings');
    await setDoc(userDocRef, {
      ...data,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err) {
    console.warn('Firestore career advisor save fallback:', err?.message);
  }
};

/**
 * Loads historical daily career readiness snapshots from Firestore (`users/{uid}/careerAdvisor/readinessSnapshots`)
 * with UID-scoped localStorage fallback.
 */
export const loadReadinessSnapshots = async (userId) => {
  let localSnapshots = [];
  try {
    const raw = localStorage.getItem(getSnapshotsKey(userId));
    if (raw) localSnapshots = JSON.parse(raw);
  } catch {
    localSnapshots = [];
  }

  if (!userId) return Array.isArray(localSnapshots) ? localSnapshots : [];

  try {
    const [db, { doc, getDoc }] = await loadFs();
    const ref = doc(db, 'users', userId, 'careerAdvisor', 'readinessSnapshots');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const remote = Array.isArray(snap.data()?.items) ? snap.data().items : [];
      localStorage.setItem(getSnapshotsKey(userId), JSON.stringify(remote));
      return remote;
    }
  } catch (err) {
    console.warn('Firestore readiness snapshot read fallback:', err?.message);
  }

  return Array.isArray(localSnapshots) ? localSnapshots : [];
};

/**
 * Records today's readiness snapshot with daily deduplication (writes at most once per day unless changed).
 */
export const recordReadinessSnapshot = async (userId, existingSnapshots = [], snapshot = {}) => {
  const todayEntry = (Array.isArray(existingSnapshots) ? existingSnapshots : []).find(
    (s) => s?.date === snapshot?.date
  );
  if (
    todayEntry &&
    todayEntry.readiness === Math.round(Number(snapshot?.readiness)) &&
    todayEntry.verifiedSkills === (Number(snapshot?.verifiedSkills) || 0) &&
    todayEntry.dsaSolved === (Number(snapshot?.dsaSolved) || 0)
  ) {
    return existingSnapshots;
  }

  const next = upsertDailySnapshot(existingSnapshots, snapshot);
  try {
    localStorage.setItem(getSnapshotsKey(userId), JSON.stringify(next));
  } catch {
    // ignore quota errors
  }

  if (userId) {
    try {
      const [db, { doc, setDoc }] = await loadFs();
      const ref = doc(db, 'users', userId, 'careerAdvisor', 'readinessSnapshots');
      await setDoc(ref, { items: next, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (err) {
      console.warn('Firestore readiness snapshot save fallback:', err?.message);
    }
  }

  return next;
};

/**
 * Loads student adaptive personalization & feedback history from `users/{uid}/careerAdvisor/personalization`
 * with UID-scoped localStorage fallback.
 */
export const loadPersonalization = async (userId) => {
  let local = createDefaultPersonalization();
  try {
    const raw = localStorage.getItem(getPersonalizationKey(userId));
    if (raw) local = { ...createDefaultPersonalization(), ...JSON.parse(raw) };
  } catch {
    local = createDefaultPersonalization();
  }

  if (!userId) return local;

  try {
    const [db, { doc, getDoc }] = await loadFs();
    const ref = doc(db, 'users', userId, 'careerAdvisor', 'personalization');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const merged = { ...createDefaultPersonalization(), ...snap.data() };
      localStorage.setItem(getPersonalizationKey(userId), JSON.stringify(merged));
      return merged;
    }
  } catch (err) {
    console.warn('Firestore personalization read fallback:', err?.message);
  }

  return local;
};

/**
 * Persists student adaptive personalization & feedback history to UID-scoped storage and Firestore.
 */
export const savePersonalization = async (userId, data) => {
  const payload = {
    ...createDefaultPersonalization(),
    ...(data || {}),
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(getPersonalizationKey(userId), JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }

  if (userId) {
    try {
      const [db, { doc, setDoc }] = await loadFs();
      const ref = doc(db, 'users', userId, 'careerAdvisor', 'personalization');
      await setDoc(ref, payload, { merge: true });
    } catch (err) {
      console.warn('Firestore personalization save fallback:', err?.message);
    }
  }

  return payload;
};

