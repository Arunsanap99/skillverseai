import { create } from 'zustand';
import { aptitudeService } from '../services/aptitudeService';

export const useAptitudeStore = create((set, get) => ({
  // Active Test Session State
  currentTest: null,
  currentIndex: 0,
  userAnswers: {},
  flaggedQuestions: [],
  timeRemaining: 30 * 60, // 30 minutes in seconds (1800s)
  isTestActive: false,
  isSubmitting: false,
  testResult: null,
  attemptsHistory: null,
  error: null,

  /**
   * Start a new test or retake
   */
  startTest: (testData) => {
    set({
      currentTest: testData,
      currentIndex: 0,
      userAnswers: {},
      flaggedQuestions: [],
      timeRemaining: (testData.durationMinutes || 30) * 60,
      isTestActive: true,
      isSubmitting: false,
      testResult: null,
      error: null,
    });
  },

  /**
   * Set user answer for question
   */
  selectOption: (questionId, optionKey) => {
    set((state) => ({
      userAnswers: {
        ...state.userAnswers,
        [questionId]: optionKey,
      },
    }));
  },

  /**
   * Clear user answer
   */
  clearOption: (questionId) => {
    set((state) => {
      const updated = { ...state.userAnswers };
      delete updated[questionId];
      return { userAnswers: updated };
    });
  },

  /**
   * Toggle Mark for Review
   */
  toggleFlag: (questionId) => {
    set((state) => {
      const exists = state.flaggedQuestions.includes(questionId);
      return {
        flaggedQuestions: exists
          ? state.flaggedQuestions.filter((id) => id !== questionId)
          : [...state.flaggedQuestions, questionId],
      };
    });
  },

  /**
   * Navigation actions
   */
  goToQuestion: (index) => {
    const { currentTest } = get();
    if (!currentTest?.questions) return;
    const clamped = Math.max(0, Math.min(index, currentTest.questions.length - 1));
    set({ currentIndex: clamped });
  },

  nextQuestion: () => {
    const { currentIndex, currentTest } = get();
    if (!currentTest?.questions) return;
    if (currentIndex < currentTest.questions.length - 1) {
      set({ currentIndex: currentIndex + 1 });
    }
  },

  prevQuestion: () => {
    const { currentIndex } = get();
    if (currentIndex > 0) {
      set({ currentIndex: currentIndex - 1 });
    }
  },

  /**
   * Decrement timer
   */
  tickTimer: () => {
    set((state) => {
      if (state.timeRemaining <= 1) {
        return { timeRemaining: 0 };
      }
      return { timeRemaining: state.timeRemaining - 1 };
    });
  },

  /**
   * Submit test for secure server-side scoring
   */
  submitTest: async () => {
    const { currentTest, userAnswers, timeRemaining, isSubmitting } = get();
    if (!currentTest || isSubmitting) return null;

    set({ isSubmitting: true, error: null });

    try {
      const totalSeconds = (currentTest.durationMinutes || 30) * 60;
      const timeSpentSeconds = Math.max(0, totalSeconds - timeRemaining);

      const result = await aptitudeService.submitTest(currentTest.id, {
        userAnswers,
        timeSpentSeconds,
      });

      set({
        testResult: result,
        isTestActive: false,
        isSubmitting: false,
      });

      return result;
    } catch (err) {
      console.error('[useAptitudeStore] submitTest error:', err);
      set({
        error: err.response?.data?.message || err.message || 'Submission failed. Please retry.',
        isSubmitting: false,
      });
      return null;
    }
  },

  /**
   * Unlimited Retake: Restarts the current test
   */
  retakeCurrentTest: () => {
    const { currentTest } = get();
    if (currentTest) {
      get().startTest(currentTest);
    }
  },

  /**
   * Set specific test result (e.g. when opening a previous attempt)
   */
  setTestResult: (result) => {
    set({
      testResult: result,
      isTestActive: false,
      isSubmitting: false,
    });
  },

  /**
   * Reset store
   */
  resetTestState: () => {
    set({
      currentTest: null,
      currentIndex: 0,
      userAnswers: {},
      flaggedQuestions: [],
      timeRemaining: 30 * 60,
      isTestActive: false,
      isSubmitting: false,
      testResult: null,
      error: null,
    });
  },
}));
