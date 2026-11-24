import { create } from 'zustand';
import {
  fetchAllLeetCodeProblems,
  loadCachedUserProgress,
  subscribeToRealtimeUserProgress,
  syncUserProgressToCloud,
} from '../services/codingPlatformService';
import { formatLocalDate } from '../utils/dateUtils';

export const useCodingPlatformStore = create((set, get) => {
  const initialProgress = loadCachedUserProgress();

  return {
    activeTab: 'dashboard', // 'dashboard' | 'companies' | 'topics'
    problems: [],
    solvedMap: initialProgress.solved || {},
    attemptingMap: initialProgress.attempting || {},
    bookmarkedMap: initialProgress.bookmarked || {},
    isLoading: true,
    unsubscribe: null,

    // Problem link opener (opens authentic LeetCode problem directly)
    activeProblemForSolving: null,
    openProblemSolver: (problem) => {
      if (problem?.link) {
        window.open(problem.link, '_blank');
      }
    },
    closeProblemSolver: () => set({ activeProblemForSolving: null }),

    // Company state & filters
    companySearchQuery: '',
    companyLetterFilter: 'All',
    companySortBy: 'alphabetical', // 'alphabetical' | 'questions' | 'recent'
    selectedCompanyDetail: null,

    // Topic state & filters
    topicSearchQuery: '',
    selectedTopicCategory: 'All',
    selectedTopicDetail: null,

    // Tab switcher
    setActiveTab: (tab) =>
      set({
        activeTab: tab,
        selectedCompanyDetail: null,
        selectedTopicDetail: null,
      }),

    // Initialize real-time sync with 3,392 LeetCode problems & Firebase progress
    initRealtime: async (userId) => {
      // 1. Fetch full problems dataset
      set({ isLoading: true });
      try {
        const fullProblems = await fetchAllLeetCodeProblems();
        set({ problems: fullProblems, isLoading: false });
      } catch (e) {
        console.warn('Failed to load full problems:', e);
        set({ isLoading: false });
      }

      // 2. Attach Real-time listener for user progress
      const existing = get().unsubscribe;
      if (existing) existing();

      const unsubscribe = subscribeToRealtimeUserProgress(userId, (progress) => {
        set({
          solvedMap: progress?.solved || {},
          attemptingMap: progress?.attempting || {},
          bookmarkedMap: progress?.bookmarked || {},
        });
      });

      set({ unsubscribe });
    },

    // Company filter actions
    setCompanySearchQuery: (query) => set({ companySearchQuery: query }),
    setCompanyLetterFilter: (letter) => set({ companyLetterFilter: letter }),
    setCompanySortBy: (sort) => set({ companySortBy: sort }),
    setSelectedCompanyDetail: (comp) => set({ selectedCompanyDetail: comp }),

    // Topic filter actions
    setTopicSearchQuery: (query) => set({ topicSearchQuery: query }),
    setSelectedTopicCategory: (cat) => set({ selectedTopicCategory: cat }),
    setSelectedTopicDetail: (topic) => set({ selectedTopicDetail: topic }),

    // Real-time Solved Toggle (Records date for activity heatmap)
    toggleSolved: (problemId) => {
      const currentSolved = { ...get().solvedMap };
      const currentAttempting = { ...get().attemptingMap };
      const today = formatLocalDate(new Date());

      if (currentSolved[problemId]) {
        delete currentSolved[problemId];
      } else {
        currentSolved[problemId] = today;
        delete currentAttempting[problemId];
      }

      set({ solvedMap: currentSolved, attemptingMap: currentAttempting });
      syncUserProgressToCloud(null, {
        solved: currentSolved,
        attempting: currentAttempting,
        bookmarked: get().bookmarkedMap,
      });
    },

    // Set precise problem status: 'not_started' | 'attempting' | 'solved'
    setProblemStatus: (problemId, status) => {
      const currentSolved = { ...get().solvedMap };
      const currentAttempting = { ...get().attemptingMap };
      const today = formatLocalDate(new Date());

      if (status === 'solved') {
        currentSolved[problemId] = today;
        delete currentAttempting[problemId];
      } else if (status === 'attempting') {
        currentAttempting[problemId] = true;
        delete currentSolved[problemId];
      } else {
        // 'not_started'
        delete currentSolved[problemId];
        delete currentAttempting[problemId];
      }

      set({ solvedMap: currentSolved, attemptingMap: currentAttempting });
      syncUserProgressToCloud(null, {
        solved: currentSolved,
        attempting: currentAttempting,
        bookmarked: get().bookmarkedMap,
      });
    },

    // Cycle problem status: 'not_started' -> 'attempting' -> 'solved' -> 'not_started'
    cycleProblemStatus: (problemId) => {
      const isSolved = !!get().solvedMap[problemId];
      const isAttempting = !!get().attemptingMap[problemId];

      if (!isSolved && !isAttempting) {
        // Not Started -> Attempting (in progress without solving)
        get().setProblemStatus(problemId, 'attempting');
      } else if (isAttempting) {
        // Attempting -> Solved
        get().setProblemStatus(problemId, 'solved');
      } else {
        // Solved -> Not Started (reset)
        get().setProblemStatus(problemId, 'not_started');
      }
    },

    // Real-time Bookmark Toggle
    toggleBookmark: (problemId) => {
      const current = { ...get().bookmarkedMap };
      if (current[problemId]) {
        delete current[problemId];
      } else {
        current[problemId] = true;
      }

      set({ bookmarkedMap: current });
      syncUserProgressToCloud(null, {
        solved: get().solvedMap,
        attempting: get().attemptingMap,
        bookmarked: current,
      });
    },
  };
});

export default useCodingPlatformStore;
