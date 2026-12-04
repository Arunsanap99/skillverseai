import { create } from 'zustand';
import { auth } from '../services/firebase';
import { interviewService } from '../services/interviewService';
import {
  saveInterviewToFirebase,
  loadInterviewHistoryFromFirebase,
} from '../services/firebaseInterviewSync';

const isSyntheticHistoryItem = (item) => {
  const id = item?.interviewId || '';
  return id.startsWith('intv_bench_') || id.startsWith('intv_demo_');
};

const getSessionCheckpointKey = (uid) =>
  `skillverse_active_interview_${uid || auth?.currentUser?.uid || 'guest'}`;

const saveSessionCheckpoint = (state) => {
  try {
    const uid = auth?.currentUser?.uid || state?.config?.studentId || 'guest';
    if (!state?.activeSession?.interviewId) return;
    localStorage.setItem(
      getSessionCheckpointKey(uid),
      JSON.stringify({
        ownerId: uid,
        interviewId: state.activeSession.interviewId,
        config: state.config,
        activeSession: state.activeSession,
        currentQuestionIndex: state.currentQuestionIndex || 0,
        candidateTranscripts: state.candidateTranscripts || [],
        codeSubmissions: state.codeSubmissions || [],
        savedAt: Date.now(),
      })
    );
  } catch (_) {}
};

const clearSessionCheckpoint = (uid = null) => {
  try {
    localStorage.removeItem(getSessionCheckpointKey(uid));
  } catch (_) {}
};

const DEFAULT_CONFIG = {
  track: 'role', // 'role' | 'skill' | 'core' | 'resume'
  role: 'software-developer',
  roleTitle: 'Software Developer',
  selectedTechnologies: ['JavaScript', 'HTML', 'CSS', 'React', 'Git'],
  selectedCoreSubjects: ['dsa'],
  experienceLevel: 'Fresher', // 'Fresher' | '0–2 Years' | '2–5 Years' | '5+ Years'
  interviewModes: ['Technical'], // ['Technical', 'Logical', 'HR']
  interviewType: 'Technical',
  questionSource: 'question-bank', // 'question-bank' | 'ai-generated'
  difficulty: 'Medium', // 'Easy' | 'Medium' | 'Difficult'
  conversationLanguage: 'English', // 'English' | 'Hindi' | 'Hinglish'
  language: 'English',
  duration: 30, // in minutes (15, 30, 45, 60; for resume: 30, 45, 60)
  questionCount: 10,
  codingRound: false,
  interviewerId: 'ananya-deshmukh',
  interviewerName: 'Ananya Deshmukh',
  interviewerPersona: 'ananya-deshmukh',
  videoEnabled: true,
  visualCoachingEnabled: true,
  jobDescription: '',
  resumeFileName: '',
  resumeText: '',
  resumeParsedData: null,
};

export const useInterviewStore = create((set, get) => ({
  stage: 'dashboard', // 'dashboard' | 'type-select' | 'configure' | 'device-check' | 'room' | 'report'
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
        interviewType: track === 'hr' ? 'HR' : 'Technical',
        interviewModes: track === 'hr' ? ['HR'] : ['Technical'],
        duration: track === 'resume' ? Math.max(30, state.config.duration || 30) : state.config.duration || 40,
      },
      stage: 'configure',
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
      config: {
        ...state.config,
        track,
        interviewType: track === 'hr' ? 'HR' : 'Technical',
      },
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

      // Skip update if no values actually changed to prevent state churn and re-render loops
      let changed = false;
      const currentConfig = state.config || {};
      for (const [key, val] of Object.entries(safePatch)) {
        if (Array.isArray(val)) {
          const prev = currentConfig[key];
          if (!Array.isArray(prev) || prev.length !== val.length || prev.some((v, i) => v !== val[i])) {
            changed = true;
            break;
          }
        } else if (currentConfig[key] !== val) {
          changed = true;
          break;
        }
      }

      if (!changed) {
        return state;
      }

      return { config: { ...currentConfig, ...safePatch } };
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

      const uid = auth?.currentUser?.uid || null;
      const [rolesData, studentProfileData, apiHistoryData, firebaseHistoryData] = await Promise.all([
        interviewService.getRoles(),
        uid ? interviewService.getStudentProfile(uid) : Promise.resolve(null),
        interviewService.getUserHistory(),
        loadInterviewHistoryFromFirebase(uid),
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

      const mergedById = new Map();
      const combined = [
        ...(Array.isArray(firebaseHistoryData) ? firebaseHistoryData : []),
        ...(Array.isArray(apiHistoryData) ? apiHistoryData : []),
      ];
      combined.forEach((item) => {
        if (item?.interviewId && !isSyntheticHistoryItem(item) && !mergedById.has(item.interviewId)) {
          mergedById.set(item.interviewId, item);
        }
      });

      const realHistory = Array.from(mergedById.values()).sort(
        (a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime()
      );
      set({ history: realHistory });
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

      const sessionPlan = await interviewService.createSession({
        ...config,
        studentId: auth?.currentUser?.uid || config.studentId || 'guest',
      });

      const nextState = {
        activeSession: { ...sessionPlan, introDelivered: false },
        currentQuestionIndex: 0,
        candidateTranscripts: [],
        codeSubmissions: [],
        isCodingWorkspaceOpen: false,
        stage: 'room',
        isLoading: false,
      };
      set(nextState);
      saveSessionCheckpoint({ ...get(), ...nextState });

      return nextState.activeSession;
    } catch (error) {
      set({ error: error.message || 'Failed to start interview', isLoading: false });
      throw error;
    }
  },

  markIntroDelivered: () => {
    set((state) => {
      if (!state.activeSession || state.activeSession.introDelivered) return state;
      const updated = {
        activeSession: { ...state.activeSession, introDelivered: true },
      };
      saveSessionCheckpoint({ ...state, ...updated });
      return updated;
    });
  },

  restoreActiveSession: async () => {
    try {
      const uid = auth?.currentUser?.uid || 'guest';
      const raw = localStorage.getItem(getSessionCheckpointKey(uid));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      // Enforce strict per-user isolation and 3-hour freshness window
      if (!parsed?.interviewId || parsed.ownerId !== uid || Date.now() - (parsed.savedAt || 0) > 3 * 3600 * 1000) {
        clearSessionCheckpoint(uid);
        return null;
      }
      set({
        config: { ...get().config, ...(parsed.config || {}) },
        activeSession: parsed.activeSession,
        currentQuestionIndex: parsed.currentQuestionIndex || 0,
        candidateTranscripts: Array.isArray(parsed.candidateTranscripts) ? parsed.candidateTranscripts : [],
        codeSubmissions: Array.isArray(parsed.codeSubmissions) ? parsed.codeSubmissions : [],
      });
      return parsed;
    } catch (_) {
      return null;
    }
  },

  // Record or update an answer turn in room (prevents duplicates when both code & text are saved)
  recordAnswerTurn: (turnData) => {
    set((state) => {
      const existingIndex = turnData?.questionId
        ? state.candidateTranscripts.findIndex((t) => t.questionId === turnData.questionId)
        : -1;

      if (existingIndex === -1) {
        const updated = {
          candidateTranscripts: [...state.candidateTranscripts, turnData],
        };
        saveSessionCheckpoint({ ...state, ...updated });
        return updated;
      }

      const existing = state.candidateTranscripts[existingIndex];
      const merged = {
        ...existing,
        ...turnData,
        candidateAnswer: turnData.candidateAnswer || existing.candidateAnswer || '',
        codeAnswer: turnData.codeAnswer || existing.codeAnswer || undefined,
      };
      const updatedList = [...state.candidateTranscripts];
      updatedList[existingIndex] = merged;
      const updated = { candidateTranscripts: updatedList };
      saveSessionCheckpoint({ ...state, ...updated });
      return updated;
    });
  },

  // Advance question index
  advanceQuestion: () => {
    set((state) => {
      const nextIdx = state.currentQuestionIndex + 1;
      const updated = { currentQuestionIndex: nextIdx };
      saveSessionCheckpoint({ ...state, ...updated });
      return updated;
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
        candidateName: auth?.currentUser?.displayName || 'Candidate',
        studentId: auth?.currentUser?.uid || 'guest',
      });

      clearSessionCheckpoint(auth?.currentUser?.uid || config?.studentId || 'guest');

      set((state) => ({
        activeReport: report,
        history: [report, ...state.history.filter((h) => h.interviewId !== report.interviewId)],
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
