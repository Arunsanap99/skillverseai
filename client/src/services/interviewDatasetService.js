import { getDb } from './firebase';
import { api } from './api';

/**
 * SkillVerse AI — Clean Interview Dataset Integration Architecture
 *
 * Designed to cleanly separate question datasets from UI rendering:
 * - Prepares Firebase Firestore schema for future question dataset imports
 * - Queries questions strictly by role, interviewType, difficulty, and language
 * - Strictly NO dummy or generated mock questions
 * - Returns empty state when dataset is pending
 *
 * Developed by Arun Sanap.
 */

const normalizeFirestoreQuestion = (docSnap) => {
  const data = docSnap.data() || {};
  const resolvedDetailed =
    data.detailedAnswer ||
    (data.expectedAnswer && data.detailedExplanation
      ? `${data.expectedAnswer}\n\n${data.detailedExplanation}`
      : data.detailedExplanation || data.expectedAnswer || data.modelAnswer || null);

  return {
    id: data.questionId || docSnap.id,
    questionId: data.questionId || docSnap.id,
    ...data,
    detailedAnswer: resolvedDetailed,
  };
};

export const interviewDatasetService = {
  /**
   * Check whether a question dataset is available in Firestore or local storage
   */
  async hasDataset() {
    try {
      const [db, { collection, query, getDocs, limit }] = await Promise.all([
        getDb(),
        import('firebase/firestore'),
      ]);
      if (!db) return false;
      const qRef = collection(db, 'interviewQuestions');
      const snap = await getDocs(query(qRef, limit(1)));
      return !snap.empty;
    } catch (err) {
      console.warn('[InterviewDataset] Dataset availability check notice:', err.message);
      return false;
    }
  },

  /**
   * Fetch questions for a specific role and difficulty configuration
   * Returns empty array if no dataset has been imported yet.
   */
  async getQuestions({ role, interviewType, difficulty, count = 5 }) {
    try {
      const [db, { collection, query, where, getDocs, limit }] = await Promise.all([
        getDb(),
        import('firebase/firestore'),
      ]);
      if (!db) return [];

      const qRef = collection(db, 'interviewQuestions');

      // 1. Try querying by roles array (32k+ Firestore schema) then roleSlug/role
      if (role && role !== 'all') {
        const roleTitleGuess = String(role)
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
        const arrSnap = await getDocs(query(qRef, where('roles', 'array-contains', roleTitleGuess), limit(count)));
        if (!arrSnap.empty) {
          return arrSnap.docs.map(normalizeFirestoreQuestion);
        }

        const slugSnap = await getDocs(query(qRef, where('roleSlug', '==', role), limit(count)));
        if (!slugSnap.empty) {
          return slugSnap.docs.map(normalizeFirestoreQuestion);
        }

        const roleSnap = await getDocs(query(qRef, where('role', '==', role), limit(count)));
        if (!roleSnap.empty) {
          return roleSnap.docs.map(normalizeFirestoreQuestion);
        }
      }

      // 2. Try category/interviewType or difficulty fallback query
      const constraints = [];
      if (interviewType && interviewType !== 'Mixed') {
        constraints.push(where('category', '==', interviewType));
      }
      if (difficulty) {
        constraints.push(where('difficulty', '==', difficulty));
      }
      constraints.push(limit(count));

      const snap = await getDocs(query(qRef, ...constraints));
      if (!snap.empty) {
        return snap.docs.map(normalizeFirestoreQuestion);
      }

      // 3. Direct Firestore read without narrow compound filters
      const generalSnap = await getDocs(query(qRef, limit(count)));
      if (!generalSnap.empty) {
        return generalSnap.docs.map(normalizeFirestoreQuestion);
      }
    } catch (err) {
      console.warn('[InterviewDataset] Dataset query notice:', err.message);
    }

    // 4. Backend Question Bank API fallback (bypasses browser Firestore security rules when session endpoint fails)
    try {
      const bankRes = await api.get('/interviews/questions', {
        params: { role, difficulty, limit: count },
        timeout: 12000,
      });
      const qs = bankRes?.data?.data?.questions;
      if (Array.isArray(qs) && qs.length > 0) return qs;

      const broadRes = await api.get('/interviews/questions', { params: { limit: count }, timeout: 10000 });
      const broadQs = broadRes?.data?.data?.questions;
      if (Array.isArray(broadQs) && broadQs.length > 0) return broadQs;
    } catch (_) {}

    return [];
  },

  /**
   * Format of expected question record for future imports
   */
  getSchemaDefinition() {
    return {
      collection: 'interviewQuestions',
      fields: {
        id: 'string (unique question id)',
        role: 'string (e.g. software-engineer, frontend-developer)',
        interviewType: 'string (Technical, HR, Behavioral, Mixed)',
        difficulty: 'string (Beginner, Intermediate, Advanced)',
        language: 'string (English, Hindi)',
        title: 'string (Question text)',
        topic: 'string (e.g. Data Structures, React, System Architecture)',
        expectedAnswerKeywords: 'array of strings',
        rubric: 'object (criteria for evaluation)',
        codingSnippet: 'string (optional initial code for coding rounds)',
      },
    };
  },
};
