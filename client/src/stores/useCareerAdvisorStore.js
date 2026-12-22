import { create } from 'zustand';
import {
  CAREER_ROLES,
  ASSESSMENT_QUESTIONS,
  calculateCareerMatches,
  evaluateSkillGap,
  compareCareers,
  getExplainableRecommendationDetails,
} from '../data/careerRolesData';
import {
  DEFAULT_CAREER_ACTION_PLANS,
  getActionPlanForRole,
} from '../data/careerActionPlansData';
import {
  loadCareerAdvisorData,
  saveCareerAdvisorData,
  generateAICareerPlan,
  loadSavedPlansLocal,
  savePlanLocal,
  deleteSavedPlanLocal,
} from '../services/careerAdvisorService';
import { sendCareerCoachMessage as apiSendCoachMessage } from '../services/careerCoachService';
import { useStudentProfileStore } from './useStudentProfileStore';
import { useDashboardStore } from './useDashboardStore';

const INITIAL_PREFERENCES = {
  targetRoles: [
    'Software Development Engineer (SDE-1)',
    'Full-Stack Developer',
    'Backend Systems Engineer',
  ],
  preferredLocations: ['Bengaluru', 'Hyderabad', 'Pune', 'Remote'],
  workMode: 'Hybrid / Remote',
  preferredIndustries: ['FinTech & Payments', 'Cloud Infrastructure & SaaS', 'AI & Developer Platforms'],
  expectedCtc: '₹18,00,000 - ₹28,00,000 / year (18-28 LPA)',
  availability: 'June 2026 Batch (Immediate for 6-Month Internship)',
  relocation: true,
};

const INITIAL_ACTIVITIES = [
  {
    id: 'act-1',
    title: 'Career Trajectory Initialized',
    type: 'milestone',
    date: 'Today',
    desc: 'Profile connected with Placement Readiness benchmarks and algorithmic trajectory.',
  },
  {
    id: 'act-2',
    title: 'Verified Skill Milestone',
    type: 'skill',
    date: 'Yesterday',
    desc: 'Demonstrated mastery across 11 core competencies including React, Node.js, and SQL.',
  },
  {
    id: 'act-3',
    title: 'Target Roles Configured',
    type: 'target',
    date: '3 days ago',
    desc: 'Set primary career targets for Software Engineer (SDE-1) & Full-Stack Developer.',
  },
];

const INITIAL_CHAT_MESSAGES = [
  {
    id: 'msg-init-1',
    role: 'assistant',
    content: `Hello! I am your **SkillVerse AI Career Coach**.

I am connected directly to your student profile, career assessments, and diagnostic skill gap matrices. I provide personalized, actionable, evidence-based career advice to help you crack Tier-1 tech placements and high-growth internships.

Select one of the suggested prompts below or ask any question!`,
    followUps: [
      'Which career is suitable for me?',
      'How do I become a Full Stack Developer?',
      'What should I learn next?',
      'Am I ready for internships?',
    ],
    timestamp: new Date().toISOString(),
  },
];

export const useCareerAdvisorStore = create((set, get) => ({
  // Active Navigation Tab
  activeTab: 'prompt-studio', // 'prompt-studio' | 'overview' | 'recommendations' | 'gap-analysis' | 'comparison' | 'action-plan' | 'coach' | 'insights' | 'assessment' | 'profile'

  // AI Career Advisor (Groq + Mermaid Plan Engine)
  careerPrompt: '',
  setCareerPrompt: (prompt) => set({ careerPrompt: prompt }),
  isGeneratingPlan: false,
  generationError: null,
  activeCareerPlan: null,
  setActiveCareerPlan: (plan) => set({ activeCareerPlan: plan }),
  savedCareerPlans: [
    {
      id: 'plan_fsd_demo',
      title: 'Full-Stack Developer (6-Month Placement Strategy)',
      careerGoal: 'Full-Stack Developer at Tier-1 Product Company',
      originalPrompt: 'I want to become a Full-Stack Developer in 6 months with hands-on projects and interview prep.',
      currentLevel: 'Beginner / Intermediate',
      targetLevel: 'Production Engineer (SDE-1)',
      timeline: '6 months',
      progress: 35,
      createdAt: '2026-11-08T10:00:00.000Z',
    },
    {
      id: 'plan_ai_demo',
      title: 'AI & Machine Learning Engineer Trajectory',
      careerGoal: 'AI Engineer from beginner level',
      originalPrompt: 'I want to become an AI Engineer from beginner level focusing on LLMs and PyTorch.',
      currentLevel: 'Beginner',
      targetLevel: 'Applied AI Engineer',
      timeline: '9 months',
      progress: 15,
      createdAt: '2026-11-05T14:30:00.000Z',
    },
  ],
  optionalPreferences: {},
  updateOptionalPreferences: (patch) =>
    set((state) => ({
      optionalPreferences: { ...state.optionalPreferences, ...patch },
    })),

  // Execute Groq Career Plan Generation Pipeline
  executeGenerateCareerPlan: async (overridePrompt) => {
    const { careerPrompt, optionalPreferences } = get();
    const promptToUse = (overridePrompt || careerPrompt || '').trim();

    if (!promptToUse || promptToUse.length < 10) {
      set({ generationError: 'Please enter a career goal of at least 10 characters.' });
      return null;
    }

    set({ isGeneratingPlan: true, generationError: null });

    try {
      const studentProfile = useStudentProfileStore.getState().profile || {};
      const planData = await generateAICareerPlan({
        prompt: promptToUse,
        preferences: optionalPreferences,
        studentProfile,
      });

      const userId = get().userId;
      // Persist plan locally scoped by user
      savePlanLocal(planData, userId);
      const allSaved = loadSavedPlansLocal(userId);

      set({
        activeCareerPlan: planData,
        savedCareerPlans: allSaved.length ? allSaved : [planData, ...get().savedCareerPlans],
        isGeneratingPlan: false,
        generationError: null,
      });

      return planData;
    } catch (err) {
      console.error('Failed to generate career plan:', err);
      set({
        isGeneratingPlan: false,
        generationError: err.message || 'Failed to generate career plan. Please try again.',
      });
      return null;
    }
  },

  deleteSavedPlan: (planId) => {
    const updated = deleteSavedPlanLocal(planId, get().userId);
    set((state) => ({
      savedCareerPlans: updated,
      activeCareerPlan: state.activeCareerPlan?.id === planId ? null : state.activeCareerPlan,
    }));
  },

  togglePlanTask: (phaseIndex, taskIndex) => {
    set((state) => {
      if (!state.activeCareerPlan?.generatedPlan?.learningRoadmap) return state;
      const plan = JSON.parse(JSON.stringify(state.activeCareerPlan));
      const rawRoadmap = plan.generatedPlan.learningRoadmap;
      const phases = Array.isArray(rawRoadmap) ? rawRoadmap : (rawRoadmap.phases || []);
      const phase = phases[phaseIndex];
      if (phase && phase.tasks && phase.tasks[taskIndex]) {
        const task = phase.tasks[taskIndex];
        if (typeof task === 'string') {
          phase.tasks[taskIndex] = { title: task, completed: true };
        } else {
          task.completed = !task.completed;
        }
      }

      // Calculate total progress
      let totalTasks = 0;
      let completedTasks = 0;
      phases.forEach((p) => {
        (p.tasks || []).forEach((t) => {
          totalTasks++;
          if (typeof t === 'object' && t.completed) completedTasks++;
        });
      });

      plan.progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
      savePlanLocal(plan, state.userId);

      return {
        activeCareerPlan: plan,
        savedCareerPlans: loadSavedPlansLocal(state.userId),
      };
    });
  },

  // Assessment State
  assessmentResponses: {},
  assessmentStep: 0,
  isAssessmentCompleted: false,
  completedAt: null,

  // Selected Career & Modals
  selectedCareerId: 'software-engineer',
  isDetailsModalOpen: false,
  isEditPreferencesOpen: false,

  // Skill Gap Analysis State (Task 1)
  gapAnalysisTargetRoleId: 'full-stack-developer',

  // Career Comparison State (Task 4)
  comparisonRoleIds: ['full-stack-developer', 'backend-developer', 'software-engineer'],

  // Explainable Recommendation Modal (Task 5)
  explainableModalRoleId: null,

  // Action Plan State (Part 3 Task 2)
  actionPlanRoleId: 'full-stack-developer',
  actionPlans: {}, // { [roleId]: milestones[] }
  roadmapModalMilestone: null, // modal for roadmap integration confirmation

  // AI Career Coach State (Part 3 Task 1)
  chatMessages: INITIAL_CHAT_MESSAGES,
  isCoachLoading: false,
  coachError: null,

  // Career Preferences & Activity Log
  careerPreferences: INITIAL_PREFERENCES,
  activities: INITIAL_ACTIVITIES,

  // Loading & Initialization status
  isInitialized: false,
  userId: null,

  // Actions
  setActiveTab: (tab) => set({ activeTab: tab }),

  initCareerAdvisor: async (userId) => {
    const profilePrefs = useStudentProfileStore.getState().careerPreferences;
    const basePrefs = profilePrefs?.targetRoles?.length ? profilePrefs : INITIAL_PREFERENCES;

    const localSaved = loadSavedPlansLocal(userId);
    set({ savedCareerPlans: localSaved && localSaved.length > 0 ? localSaved : [] });

    const savedData = await loadCareerAdvisorData(userId);

    if (savedData) {
      set({
        assessmentResponses: savedData.assessmentResponses || {},
        isAssessmentCompleted: !!savedData.isAssessmentCompleted,
        completedAt: savedData.completedAt || null,
        careerPreferences: savedData.careerPreferences || basePrefs,
        activities: savedData.activities || INITIAL_ACTIVITIES,
        actionPlans: savedData.actionPlans || {},
        chatMessages: savedData.chatMessages?.length ? savedData.chatMessages : INITIAL_CHAT_MESSAGES,
        userId,
        isInitialized: true,
      });
    } else {
      set({
        assessmentResponses: {},
        assessmentStep: 0,
        isAssessmentCompleted: false,
        completedAt: null,
        careerPreferences: basePrefs,
        activities: INITIAL_ACTIVITIES,
        actionPlans: {},
        chatMessages: INITIAL_CHAT_MESSAGES,
        activeCareerPlan: null,
        userId,
        isInitialized: true,
      });
    }
  },

  // Assessment Actions
  setAssessmentResponse: (questionId, optionId) => {
    set((state) => {
      const newResponses = {
        ...state.assessmentResponses,
        [questionId]: optionId,
      };
      return { assessmentResponses: newResponses };
    });
  },

  nextAssessmentStep: () => {
    const { assessmentStep } = get();
    if (assessmentStep < ASSESSMENT_QUESTIONS.length - 1) {
      set({ assessmentStep: assessmentStep + 1 });
    }
  },

  prevAssessmentStep: () => {
    const { assessmentStep } = get();
    if (assessmentStep > 0) {
      set({ assessmentStep: assessmentStep - 1 });
    }
  },

  setAssessmentStep: (step) => set({ assessmentStep: step }),

  submitAssessment: () => {
    const now = new Date().toISOString();
    set((state) => {
      const newActivity = {
        id: `act-${Date.now()}`,
        title: 'Career Discovery Assessment Completed',
        type: 'assessment',
        date: 'Just now',
        desc: 'Completed all 8 technical domain questions. Recommendations updated deterministically.',
      };

      const updated = {
        ...state,
        isAssessmentCompleted: true,
        completedAt: now,
        activities: [newActivity, ...state.activities.slice(0, 7)],
      };

      saveCareerAdvisorData(state.userId, {
        assessmentResponses: updated.assessmentResponses,
        isAssessmentCompleted: true,
        completedAt: now,
        careerPreferences: updated.careerPreferences,
        activities: updated.activities,
        actionPlans: updated.actionPlans,
        chatMessages: updated.chatMessages,
      });

      return updated;
    });
  },

  resetAssessment: () => {
    set((state) => {
      const updated = {
        ...state,
        assessmentResponses: {},
        assessmentStep: 0,
        isAssessmentCompleted: false,
        completedAt: null,
      };

      saveCareerAdvisorData(state.userId, {
        assessmentResponses: {},
        isAssessmentCompleted: false,
        completedAt: null,
        careerPreferences: updated.careerPreferences,
        activities: updated.activities,
        actionPlans: updated.actionPlans,
        chatMessages: updated.chatMessages,
      });

      return updated;
    });
  },

  // Modals
  openCareerDetails: (careerId) => {
    set({
      selectedCareerId: careerId,
      isDetailsModalOpen: true,
    });
  },

  closeCareerDetails: () => set({ isDetailsModalOpen: false }),

  openEditPreferences: () => set({ isEditPreferencesOpen: true }),
  closeEditPreferences: () => set({ isEditPreferencesOpen: false }),

  // Update Career Preferences without modifying unrelated profile info
  updateCareerPreferences: (newPreferences) => {
    set((state) => {
      const updatedPrefs = {
        ...state.careerPreferences,
        ...newPreferences,
      };

      try {
        const studentProfileStore = useStudentProfileStore.getState();
        if (studentProfileStore.updateCareerPreferences) {
          studentProfileStore.updateCareerPreferences(updatedPrefs);
        }
      } catch (e) {
        console.warn('Could not sync to studentProfileStore:', e);
      }

      const newActivity = {
        id: `act-${Date.now()}`,
        title: 'Career Preferences Updated',
        type: 'target',
        date: 'Just now',
        desc: `Updated target roles to ${updatedPrefs.targetRoles?.slice(0, 2).join(', ')}.`,
      };

      const updatedActivities = [newActivity, ...state.activities.slice(0, 7)];

      saveCareerAdvisorData(state.userId, {
        assessmentResponses: state.assessmentResponses,
        isAssessmentCompleted: state.isAssessmentCompleted,
        completedAt: state.completedAt,
        careerPreferences: updatedPrefs,
        activities: updatedActivities,
        actionPlans: state.actionPlans,
        chatMessages: state.chatMessages,
      });

      return {
        careerPreferences: updatedPrefs,
        activities: updatedActivities,
        isEditPreferencesOpen: false,
      };
    });
  },

  // Computed Recommendations Helper
  getRecommendations: () => {
    const studentProfile = useStudentProfileStore.getState();
    const { assessmentResponses, careerPreferences } = get();

    const mergedProfile = {
      ...studentProfile,
      careerPreferences: {
        ...(studentProfile.careerPreferences || {}),
        ...careerPreferences,
      },
    };

    return calculateCareerMatches(mergedProfile, assessmentResponses);
  },

  // Computed Readiness Score
  getReadinessMetrics: () => {
    const studentProfile = useStudentProfileStore.getState();
    const { isAssessmentCompleted } = get();

    const skills = studentProfile.skills || [];
    const verifiedCount = skills.filter((s) => s.verified).length;
    const totalSkills = Math.max(1, skills.length);
    const verifiedRatio = verifiedCount / totalSkills; // max 40 pts

    const projects = studentProfile.projects || [];
    const projectScore = Math.min(25, projects.length * 8); // max 25 pts

    const experiences = studentProfile.experiences || [];
    const expScore = Math.min(20, experiences.length * 10); // max 20 pts

    const assessmentBonus = isAssessmentCompleted ? 15 : 5; // max 15 pts

    const overallScore = Math.min(99, Math.round(verifiedRatio * 40 + projectScore + expScore + assessmentBonus));

    const items = [
      { id: 'edu', label: 'Academic & Coursework Verified', done: !!studentProfile.education?.college },
      { id: 'skills', label: '10+ Technical Skills Cataloged', done: skills.length >= 10 },
      { id: 'verified', label: 'Verified Technical Competencies', done: verifiedCount >= 5 },
      { id: 'proj', label: 'Production / Featured Projects Added', done: projects.length >= 2 },
      { id: 'exp', label: 'Internship or Research Experience', done: experiences.length >= 1 },
      { id: 'assess', label: 'Career Discovery Assessment Completed', done: isAssessmentCompleted },
      { id: 'targets', label: 'Target Career Roles Defined', done: !!get().careerPreferences?.targetRoles?.length },
    ];

    const completedItems = items.filter((i) => i.done).length;
    const completionPct = Math.round((completedItems / items.length) * 100);

    return {
      overallScore,
      completionPct,
      completedItems,
      totalItems: items.length,
      items,
    };
  },

  // Skill Gap Analysis Actions & Selectors (Task 1 & 2)
  setGapAnalysisTargetRoleId: (roleId) => set({ gapAnalysisTargetRoleId: roleId }),

  getSkillGapAnalysis: () => {
    const studentProfile = useStudentProfileStore.getState();
    const { gapAnalysisTargetRoleId } = get();
    return evaluateSkillGap(gapAnalysisTargetRoleId, studentProfile);
  },

  // Career Comparison Actions & Selectors (Task 4)
  toggleComparisonRole: (roleId) => {
    set((state) => {
      const current = state.comparisonRoleIds;
      if (current.includes(roleId)) {
        if (current.length <= 1) return state;
        return { comparisonRoleIds: current.filter((id) => id !== roleId) };
      }
      if (current.length >= 3) {
        return { comparisonRoleIds: [current[0], current[1], roleId] };
      }
      return { comparisonRoleIds: [...current, roleId] };
    });
  },

  setComparisonRoles: (roleIds) => set({ comparisonRoleIds: roleIds.slice(0, 3) }),

  getCareerComparison: () => {
    const { comparisonRoleIds } = get();
    return compareCareers(comparisonRoleIds);
  },

  // Explainable Recommendation Modal Actions (Task 5)
  openExplainableModal: (roleId) => set({ explainableModalRoleId: roleId }),
  closeExplainableModal: () => set({ explainableModalRoleId: null }),

  getExplainableDetails: (roleId) => {
    const studentProfile = useStudentProfileStore.getState();
    const { assessmentResponses } = get();
    return getExplainableRecommendationDetails(roleId, studentProfile, assessmentResponses);
  },

  // ==========================================
  // PART 3 - TASK 2: CAREER ACTION PLAN
  // ==========================================
  setActionPlanRoleId: (roleId) => set({ actionPlanRoleId: roleId }),

  getCurrentActionPlan: () => {
    const { actionPlanRoleId, actionPlans } = get();
    return getActionPlanForRole(actionPlanRoleId, actionPlans);
  },

  toggleActionPlanTask: (roleId, milestoneId, taskId) => {
    set((state) => {
      const currentPlans = { ...state.actionPlans };
      const currentMilestones = getActionPlanForRole(roleId, currentPlans);

      let milestoneCompletedNow = false;
      let milestoneTitle = '';

      const updatedMilestones = currentMilestones.map((milestone) => {
        if (milestone.id !== milestoneId) return milestone;

        milestoneTitle = milestone.title;
        const updatedTasks = milestone.tasks.map((task) => {
          if (task.id === taskId) {
            return { ...task, completed: !task.completed };
          }
          return task;
        });

        const completedCount = updatedTasks.filter((t) => t.completed).length;
        const totalCount = updatedTasks.length;

        let status = 'Not Started';
        if (completedCount === totalCount && totalCount > 0) {
          status = 'Completed';
          if (milestone.status !== 'Completed') {
            milestoneCompletedNow = true;
          }
        } else if (completedCount > 0) {
          status = 'In Progress';
        }

        return {
          ...milestone,
          tasks: updatedTasks,
          status,
        };
      });

      currentPlans[roleId] = updatedMilestones;

      let updatedActivities = state.activities;
      if (milestoneCompletedNow) {
        const newAct = {
          id: `act-${Date.now()}`,
          title: `Milestone Completed: ${milestoneTitle}`,
          type: 'milestone',
          date: 'Just now',
          desc: `Completed all tasks for '${milestoneTitle}' in the ${roleId} action plan.`,
        };
        updatedActivities = [newAct, ...state.activities.slice(0, 6)];
      }

      saveCareerAdvisorData(state.userId, {
        assessmentResponses: state.assessmentResponses,
        isAssessmentCompleted: state.isAssessmentCompleted,
        completedAt: state.completedAt,
        careerPreferences: state.careerPreferences,
        activities: updatedActivities,
        actionPlans: currentPlans,
        chatMessages: state.chatMessages,
      });

      return {
        actionPlans: currentPlans,
        activities: updatedActivities,
      };
    });
  },

  updateMilestoneStatus: (roleId, milestoneId, nextStatus) => {
    set((state) => {
      const currentPlans = { ...state.actionPlans };
      const currentMilestones = getActionPlanForRole(roleId, currentPlans);

      const updatedMilestones = currentMilestones.map((m) => {
        if (m.id !== milestoneId) return m;
        const markAllTasks = nextStatus === 'Completed';
        return {
          ...m,
          status: nextStatus,
          tasks: m.tasks.map((t) => ({ ...t, completed: markAllTasks ? true : t.completed })),
        };
      });

      currentPlans[roleId] = updatedMilestones;

      saveCareerAdvisorData(state.userId, {
        assessmentResponses: state.assessmentResponses,
        isAssessmentCompleted: state.isAssessmentCompleted,
        completedAt: state.completedAt,
        careerPreferences: state.careerPreferences,
        activities: state.activities,
        actionPlans: currentPlans,
        chatMessages: state.chatMessages,
      });

      return { actionPlans: currentPlans };
    });
  },

  regenerateActionPlan: (roleId) => {
    set((state) => {
      const currentPlans = { ...state.actionPlans };
      const freshPlan = JSON.parse(JSON.stringify(getActionPlanForRole(roleId, {})));
      currentPlans[roleId] = freshPlan;

      const newActivity = {
        id: `act-${Date.now()}`,
        title: `Regenerated Action Plan for ${roleId}`,
        type: 'target',
        date: 'Just now',
        desc: `Refreshed all milestones and tasks aligned with current placement criteria.`,
      };

      const updatedActivities = [newActivity, ...state.activities.slice(0, 6)];

      saveCareerAdvisorData(state.userId, {
        assessmentResponses: state.assessmentResponses,
        isAssessmentCompleted: state.isAssessmentCompleted,
        completedAt: state.completedAt,
        careerPreferences: state.careerPreferences,
        activities: updatedActivities,
        actionPlans: currentPlans,
        chatMessages: state.chatMessages,
      });

      return {
        actionPlans: currentPlans,
        activities: updatedActivities,
      };
    });
  },

  // ==========================================
  // PART 3 - TASK 3: LEARNING ROADMAP INTEGRATION
  // ==========================================
  openAddToRoadmapModal: (milestone) => set({ roadmapModalMilestone: milestone }),
  closeAddToRoadmapModal: () => set({ roadmapModalMilestone: null }),

  confirmAddToRoadmap: (milestone) => {
    const dashboardStore = useDashboardStore.getState();
    if (dashboardStore.addRoadmapMilestone) {
      dashboardStore.addRoadmapMilestone({
        id: `roadmap-${milestone.id}`,
        title: milestone.title,
        status: milestone.status,
        category: 'Career Roadmap',
        relatedSkills: milestone.relatedSkills,
        estimatedDuration: milestone.estimatedDuration,
        tasks: milestone.tasks,
        progress: milestone.status === 'Completed' ? 100 : 25,
      });
    }

    set((state) => {
      const newActivity = {
        id: `act-${Date.now()}`,
        title: `Added to Learning Roadmap: ${milestone.title}`,
        type: 'milestone',
        date: 'Just now',
        desc: `Integrated action plan milestone into your active Learning Roadmap.`,
      };

      const updatedActivities = [newActivity, ...state.activities.slice(0, 6)];

      saveCareerAdvisorData(state.userId, {
        assessmentResponses: state.assessmentResponses,
        isAssessmentCompleted: state.isAssessmentCompleted,
        completedAt: state.completedAt,
        careerPreferences: state.careerPreferences,
        activities: updatedActivities,
        actionPlans: state.actionPlans,
        chatMessages: state.chatMessages,
      });

      return {
        roadmapModalMilestone: null,
        activities: updatedActivities,
      };
    });
  },

  // ==========================================
  // PART 3 - TASK 1: AI CAREER COACH
  // ==========================================
  sendCoachMessage: async (text) => {
    if (!text || !text.trim()) return;

    const userMsg = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    };

    set((state) => ({
      chatMessages: [...state.chatMessages, userMsg],
      isCoachLoading: true,
      coachError: null,
    }));

    try {
      const studentProfile = useStudentProfileStore.getState();
      const {
        actionPlanRoleId,
        assessmentResponses,
        careerPreferences,
        getSkillGapAnalysis,
        getRecommendations,
      } = get();

      const context = {
        studentProfile: {
          name: studentProfile.name,
          education: studentProfile.education,
          skills: studentProfile.skills,
          projects: studentProfile.projects,
          experiences: studentProfile.experiences,
          careerPreferences,
        },
        targetRole: actionPlanRoleId,
        assessment: { responses: assessmentResponses },
        careerRecommendations: getRecommendations(),
        skillGaps: getSkillGapAnalysis(),
        learningRoadmap: useDashboardStore.getState().milestones || [],
      };

      const history = get().chatMessages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const result = await apiSendCoachMessage({
        message: text.trim(),
        history,
        context,
      });

      const assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: result?.reply || 'I am ready to help you plan your career trajectory. What would you like to explore next?',
        followUps: result?.followUps || [
          'Which career is suitable for me?',
          'What should I learn next?',
          'Am I ready for internships?',
        ],
        timestamp: result?.timestamp || new Date().toISOString(),
      };

      set((state) => {
        const updatedChat = [...state.chatMessages, assistantMsg];

        saveCareerAdvisorData(state.userId, {
          assessmentResponses: state.assessmentResponses,
          isAssessmentCompleted: state.isAssessmentCompleted,
          completedAt: state.completedAt,
          careerPreferences: state.careerPreferences,
          activities: state.activities,
          actionPlans: state.actionPlans,
          chatMessages: updatedChat.slice(-20),
        });

        return {
          chatMessages: updatedChat,
          isCoachLoading: false,
        };
      });
    } catch (err) {
      set({
        isCoachLoading: false,
        coachError: 'Failed to receive a response from AI Coach. Please try again.',
      });
    }
  },

  clearChat: () => {
    set((state) => {
      saveCareerAdvisorData(state.userId, {
        assessmentResponses: state.assessmentResponses,
        isAssessmentCompleted: state.isAssessmentCompleted,
        completedAt: state.completedAt,
        careerPreferences: state.careerPreferences,
        activities: state.activities,
        actionPlans: state.actionPlans,
        chatMessages: INITIAL_CHAT_MESSAGES,
      });

      return {
        chatMessages: INITIAL_CHAT_MESSAGES,
        coachError: null,
      };
    });
  },
}));
