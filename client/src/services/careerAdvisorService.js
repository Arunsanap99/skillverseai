/**
 * SkillVerse AI — AI Career Advisor Persistence & Sync Service
 *
 * Persists assessment responses, target preferences, and career roadmap
 * milestones to localStorage and Cloud Firestore (`users/{uid}/careerAdvisor`).
 * Gracefully syncs career target updates to Student Profile without
 * overwriting other student profile data.
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { api } from './api';

const LOCAL_STORAGE_KEY = 'skillverse_career_advisor_data';
const SAVED_PLANS_KEY = 'skillverse_saved_career_plans';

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
export const loadSavedPlansLocal = () => {
  try {
    const raw = localStorage.getItem(SAVED_PLANS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Failed to load saved plans from localStorage:', err);
    return [];
  }
};

export const savePlanLocal = (plan) => {
  try {
    const existing = loadSavedPlansLocal();
    const filtered = existing.filter((p) => p.id !== plan.id);
    const updated = [plan, ...filtered];
    localStorage.setItem(SAVED_PLANS_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn('Failed to save plan to localStorage:', err);
    return [];
  }
};

export const deleteSavedPlanLocal = (planId) => {
  try {
    const existing = loadSavedPlansLocal();
    const updated = existing.filter((p) => p.id !== planId);
    localStorage.setItem(SAVED_PLANS_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn('Failed to delete plan from localStorage:', err);
    return [];
  }
};

export const loadCareerAdvisorLocal = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Failed to load career advisor data from localStorage:', err);
    return null;
  }
};

export const saveCareerAdvisorLocal = (data) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to save career advisor data to localStorage:', err);
  }
};

/**
 * Loads career advisor data from Firestore or local fallback
 */
export const loadCareerAdvisorData = async (userId) => {
  const localData = loadCareerAdvisorLocal();

  if (!userId || !db) {
    return localData || null;
  }

  try {
    const userDocRef = doc(db, 'users', userId, 'careerAdvisor', 'settings');
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
      const remoteData = docSnap.data();
      saveCareerAdvisorLocal(remoteData);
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
  saveCareerAdvisorLocal(data);

  if (!userId || !db) {
    return;
  }

  try {
    const userDocRef = doc(db, 'users', userId, 'careerAdvisor', 'settings');
    await setDoc(userDocRef, {
      ...data,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err) {
    console.warn('Firestore career advisor save fallback:', err?.message);
  }
};

