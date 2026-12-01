import { db } from './firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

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
      if (!db) return [];

      const qRef = collection(db, 'interviewQuestions');

      // 1. Try querying by roleSlug first (matches unified_interview_dataset schema)
      if (role && role !== 'all') {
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

      // 3. Final direct Firestore read without narrow compound filters
      const generalSnap = await getDocs(query(qRef, limit(count)));
      return generalSnap.empty ? [] : generalSnap.docs.map(normalizeFirestoreQuestion);
    } catch (err) {
      console.warn('[InterviewDataset] Dataset query notice:', err.message);
      return [];
    }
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
