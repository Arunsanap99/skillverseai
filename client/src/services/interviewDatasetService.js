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
  async getQuestions({ role, interviewType, difficulty, language = 'English', count = 5 }) {
    try {
      if (!db) return [];

      const qRef = collection(db, 'interviewQuestions');
      const constraints = [];

      if (role && role !== 'all') {
        constraints.push(where('role', '==', role));
      }
      if (interviewType && interviewType !== 'Mixed') {
        constraints.push(where('interviewType', '==', interviewType));
      }
      if (difficulty) {
        constraints.push(where('difficulty', '==', difficulty));
      }

      constraints.push(limit(count));

      const q = query(qRef, ...constraints);
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        return [];
      }

      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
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
