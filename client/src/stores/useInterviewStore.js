import { create } from 'zustand';
import { interviewService } from '../services/interviewService';
import {
  saveInterviewToFirebase,
  syncAllDataToFirebase,
  loadInterviewHistoryFromFirebase,
} from '../services/firebaseInterviewSync';

const DEFAULT_CONFIG = {
  track: 'role', // 'role' | 'skill' | 'core' | 'resume'
  role: 'software-developer',
  roleTitle: 'Software Developer',
  selectedTechnologies: ['JavaScript', 'HTML', 'CSS', 'React', 'Git'],
  selectedCoreSubjects: ['dsa'],
  experienceLevel: 'Fresher', // 'Fresher' | '0–2 Years' | '2–5 Years' | '5+ Years'
  interviewModes: ['Technical'], // ['Technical', 'Logical', 'HR']
  interviewType: 'Technical',
  difficulty: 'Medium', // 'Easy' | 'Medium' | 'Advanced'
  conversationLanguage: 'English', // 'English' | 'Hindi' | 'Hinglish'
  language: 'English',
  interviewerPersona: 'marcus',
  avatarId: 'marcus',
  duration: 30, // in minutes (15, 30, 45, 60; for resume: 30, 45, 60)
  questionCount: 10,
  codingRound: false,
  videoEnabled: true,
  visualCoachingEnabled: true,
  jobDescription: '',
  resumeFileName: '',
  resumeText: '',
  resumeParsedData: null,
  studentId: 'student_guest',
};

export const useInterviewStore = create((set, get) => ({
  stage: 'dashboard', // 'dashboard' | 'type-select' | 'configure' | 'interviewer-select' | 'device-check' | 'room' | 'report'
  dashboardTab: 'overview', // 'overview' | 'daily' | 'history' | 'analytics'
  config: { ...DEFAULT_CONFIG },
  blueprints: {},
  roles: [],
  sectors: {},
  studentProfile: null,
  activeSession: null,
  currentQuestionIndex: 0,
  candidateTranscripts: [],
  codeSubmissions: [],
  activeReport: null,
  history: [],
  isLoading: false,
  isEvaluating: false,
  error: null,
  isCodingWorkspaceOpen: false,

  // Daily Common Questions progress
  bookmarkedDailyIds: [],
  dailyCompletedIds: [],

  // Device & Media State
  mediaState: {
    cameraActive: true,
    micActive: true,
    selectedCameraId: '',
    selectedMicId: '',
    cameraPermission: 'prompt', // 'prompt' | 'granted' | 'denied'
    micPermission: 'prompt',
    isLiveKitConnected: false,
    audioLevel: 0,
    deviceCheckConfirmed: false,
  },

  // Actions
  setStage: (stage) => set({ stage }),
  setDashboardTab: (dashboardTab) => set({ dashboardTab }),
  setCodingWorkspaceOpen: (isCodingWorkspaceOpen) => set({ isCodingWorkspaceOpen }),

  selectInterviewType: (track) => {
    set((state) => ({
      config: {
        ...state.config,
        track,
        duration: track === 'resume' ? Math.max(30, state.config.duration || 30) : state.config.duration || 30,
      },
      stage: 'configure',
    }));
  },

  setInterviewerPersona: (personaId) => {
    set((state) => ({
      config: {
        ...state.config,
        interviewerPersona: personaId,
        avatarId: personaId,
      },
    }));
  },

  setResumeUpload: ({ fileName, text, parsedData }) => {
    set((state) => ({
      config: {
        ...state.config,
        resumeFileName: fileName || '',
        resumeText: text || '',
        resumeParsedData: parsedData || null,
      },
    }));
  },

  clearResumeUpload: () => {
    set((state) => ({
      config: {
        ...state.config,
        resumeFileName: '',
        resumeText: '',
        resumeParsedData: null,
      },
    }));
  },

  selectTrackAndConfigure: (track) => {
    set((state) => ({
      config: { ...state.config, track },
      stage: 'configure',
    }));
  },

  toggleBookmarkDaily: (questionId) => {
    set((state) => {
      const exists = state.bookmarkedDailyIds.includes(questionId);
      const next = exists
        ? state.bookmarkedDailyIds.filter((id) => id !== questionId)
        : [...state.bookmarkedDailyIds, questionId];
      try {
        localStorage.setItem('skillverse_bookmarked_daily', JSON.stringify(next));
      } catch (_) {}
      return { bookmarkedDailyIds: next };
    });
  },

  markDailyCompleted: (questionId) => {
    set((state) => {
      if (state.dailyCompletedIds.includes(questionId)) return state;
      const next = [...state.dailyCompletedIds, questionId];
      try {
        localStorage.setItem('skillverse_completed_daily', JSON.stringify(next));
      } catch (_) {}
      return { dailyCompletedIds: next };
    });
  },

  updateConfig: (patch) =>
    set((state) => {
      if (!patch || typeof patch !== 'object' || patch.nativeEvent || patch.target) {
        return state;
      }
      const safePatch = {};
      for (const [key, value] of Object.entries(patch)) {
        if (
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean' ||
          value === null ||
          Array.isArray(value)
        ) {
          safePatch[key] = value;
        }
      }
      return { config: { ...state.config, ...safePatch } };
    }),

  resetConfig: () => set({ config: { ...DEFAULT_CONFIG } }),

  setMediaState: (patch) =>
    set((state) => ({
      mediaState: { ...state.mediaState, ...patch },
    })),

  // Initialize and load universal roles, student profile & history
  fetchInitialData: async () => {
    try {
      set({ isLoading: true });

      // Load saved bookmarks & completed daily from local storage
      try {
        const savedBookmarks = JSON.parse(localStorage.getItem('skillverse_bookmarked_daily') || '[]');
        const savedCompleted = JSON.parse(localStorage.getItem('skillverse_completed_daily') || '[]');
        set({
          bookmarkedDailyIds: Array.isArray(savedBookmarks) ? savedBookmarks : [],
          dailyCompletedIds: Array.isArray(savedCompleted) ? savedCompleted : [],
        });
      } catch (_) {}

      const [rolesData, studentProfileData, historyData] = await Promise.all([
        interviewService.getRoles(),
        interviewService.getStudentProfile(),
        interviewService.getUserHistory(),
      ]);

      if (rolesData?.roles) {
        set({
          roles: rolesData.roles,
          sectors: rolesData.sectors || {},
        });
      }

      if (studentProfileData) {
        set({ studentProfile: studentProfileData });
      }

      if (Array.isArray(historyData)) {
        set({ history: historyData });
      }

      // Sync data to Firebase
      syncAllDataToFirebase().catch((err) => {
        console.warn('Background Firebase sync:', err);
      });
    } catch (err) {
      console.warn('Initial data loading warning:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  // Start new interview: configure -> device-check
  initiateDeviceCheck: () => {
    set({ stage: 'device-check' });
  },

  // Confirm device check and enter the live interview room
  startInterviewSession: async () => {
    const { config } = get();
    try {
      set({ isLoading: true, error: null });

      const sessionPlan = await interviewService.createSession(config);

      set({
        activeSession: sessionPlan,
        currentQuestionIndex: 0,
        candidateTranscripts: [],
        codeSubmissions: [],
        isCodingWorkspaceOpen: false,
        stage: 'room',
        isLoading: false,
      });

      return sessionPlan;
    } catch (error) {
      set({ error: error.message || 'Failed to start interview', isLoading: false });
      throw error;
    }
  },

  // Record an answer turn in room
  recordAnswerTurn: (turnData) => {
    set((state) => ({
      candidateTranscripts: [...state.candidateTranscripts, turnData],
    }));
  },

  // Advance question index
  advanceQuestion: () => {
    set((state) => {
      const nextIdx = state.currentQuestionIndex + 1;
      return { currentQuestionIndex: nextIdx };
    });
  },

  // Save code submission
  recordCodeSubmission: (codeData) => {
    set((state) => ({
      codeSubmissions: [...state.codeSubmissions, codeData],
    }));
  },

  // Complete interview and generate report
  finishInterview: async (durationSeconds = 1200) => {
    const { activeSession, config, candidateTranscripts, codeSubmissions } = get();
    try {
      set({ isEvaluating: true });

      const report = await interviewService.finalizeEvaluation({
        interviewId: activeSession?.interviewId || `intv_${Date.now()}`,
        config,
        questions: activeSession?.questions || [],
        transcripts: candidateTranscripts,
        codeSubmissions,
        durationSeconds,
      });

      set((state) => ({
        activeReport: report,
        history: [report, ...state.history],
        stage: 'report',
        isEvaluating: false,
      }));

      // Background persist completed interview to Firebase
      saveInterviewToFirebase(report).catch((e) => {
        console.warn('Firebase interview persistence notice:', e);
      });

      return report;
    } catch (error) {
      set({ error: error.message, isEvaluating: false });
      throw error;
    }
  },

  // View an existing report from history
  viewReport: (report) => {
    set({
      activeReport: report,
      stage: 'report',
    });
  },

  // Retake interview with same config
  retakeInterview: (reportConfig) => {
    if (reportConfig) {
      set({
        config: { ...get().config, ...reportConfig },
        stage: 'configure',
      });
    } else {
      set({ stage: 'configure' });
    }
  },
}));
