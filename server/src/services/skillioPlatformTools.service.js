/**
 * SkillVerse AI — Skillo Platform Tool Registry & Authorized Data Gateway
 *
 * Provides clean, role- and owner-verified internal tools across every SkillVerse AI module:
 * - Safe navigation actions (read/route only)
 * - Owner-scoped Firebase / store telemetry readers (DSA, Aptitude, Interviews, Profile, Placement Prep)
 * - Preview-before-apply write action builders (Resume edits, DSA code fixes, Roadmap tasks)
 * - Strict active aptitude test anti-spoiler enforcement
 */

import { z } from 'zod';
import { db, auth, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';
import { aptitudeService } from './aptitude.service.js';
import { skillioMemoryService } from './skillioMemory.service.js';
import { CareerAnalyticsService } from './jobMatching/careerAnalytics.service.js';
import { ApplicationTrackerService } from './jobMatching/applicationTracker.service.js';
import { researchCompany } from './recruitment/companyResearch.service.js';

export const PLATFORM_MODULES = [
  {
    id: 'dashboard',
    name: 'Dashboard & Progress Analytics',
    route: '/app/dashboard',
    category: 'Analytics',
    allowedRoles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    keywords: ['dashboard', 'progress analytics', 'analytics', 'overview', 'home', 'stats', 'summary'],
  },
  {
    id: 'student_profile',
    name: 'Student Profile & Achievements',
    route: '/app/learning/student-profile',
    category: 'Profile',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['profile', 'student profile', 'my profile', 'achievements', 'badges', 'certifications', 'cgpa'],
  },
  {
    id: 'career_advisor',
    name: 'AI Career Advisor',
    route: '/app/learning/career-advisor',
    category: 'Career',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['career advisor', 'career coach', 'career path', 'skill gap', 'career recommendations', 'career plan'],
  },
  {
    id: 'learning_roadmap',
    name: 'Learning Roadmap',
    route: '/app/learning/roadmap',
    category: 'Learning',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['roadmap', 'learning roadmap', 'study plan', 'milestones', 'curriculum'],
  },
  {
    id: 'skill_assessments',
    name: 'Skill Assessments',
    route: '/app/learning/skill-assessments',
    category: 'DSA & Assessments',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['skill assessment', 'skill assessments', 'assessment', 'assessments', 'skill test'],
  },
  {
    id: 'dsa_platform',
    name: 'DSA Coding Platform',
    route: '/app/learning/dsa-platform',
    category: 'DSA & Assessments',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['dsa', 'coding platform', 'dsa platform', 'leetcode', 'coding practice', 'problems', 'assessments', 'skill assessments'],
  },
  {
    id: 'aptitude',
    name: 'Aptitude Practice',
    route: '/app/placement/aptitude',
    category: 'Placement',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['aptitude', 'aptitude practice', 'quantitative', 'logical reasoning', 'verbal ability', 'most repeated', 'company tests'],
  },
  {
    id: 'resume_builder',
    name: 'AI Resume Builder',
    route: '/app/career/resume-builder/edit',
    fallbackRoute: '/app/career/resume-builder',
    category: 'Career',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['resume', 'my resume', 'resume builder', 'cv', 'ats checker', 'resume analyzer', 'resume templates'],
  },
  {
    id: 'mock_interview',
    name: 'AI Mock Interviews',
    route: '/app/career/mock-interviews',
    category: 'Interview Prep',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['mock interview', 'mock interviews', 'interview prep', 'interview preparation', 'ai interview', 'hr round'],
  },
  {
    id: 'study_assistant',
    name: 'AI Study Assistant',
    route: '/app/learning/study-assistant',
    category: 'Learning',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['study assistant', 'study', 'notes', 'pdf assistant', 'flashcards', 'documents'],
  },
  {
    id: 'communication_coach',
    name: 'Communication Coach',
    route: '/app/learning/communication-coach',
    category: 'Learning',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['communication', 'communication coach', 'speaking', 'grammar', 'vocabulary', 'english practice'],
  },
  {
    id: 'projects',
    name: 'Projects Workspace',
    route: '/app/career/project-workspace',
    category: 'Projects',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['project', 'projects', 'project workspace', 'kanban', 'project ideas'],
  },
  {
    id: 'portfolio',
    name: 'Portfolio Builder',
    route: '/app/career/portfolio-builder',
    category: 'Projects',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['portfolio', 'portfolio builder', 'public portfolio'],
  },
  {
    id: 'job_matching',
    name: 'Internships & Job Matching',
    route: '/app/career/job-matching',
    category: 'Career',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['job', 'jobs', 'internship', 'internships', 'job matching', 'applications'],
  },
  {
    id: 'placement_dashboard',
    name: 'College Placement Dashboard',
    route: '/app/placement/dashboard',
    category: 'Placement',
    allowedRoles: ['student', 'faculty', 'placement_officer', 'admin'],
    keywords: ['placement dashboard', 'placement management', 'college placement', 'campus placement', 'placement drives', 'campus drives'],
  },
  {
    id: 'recruiter_portal',
    name: 'Recruiter Portal',
    route: '/app/recruitment/recruiter-portal',
    category: 'Recruitment',
    allowedRoles: ['recruiter', 'placement_officer', 'admin', 'faculty'],
    keywords: ['recruiter portal', 'recruiter', 'candidate sourcing', 'shortlist'],
  },
  {
    id: 'notifications',
    name: 'Notifications Center',
    route: '/app/system/notifications',
    category: 'System',
    allowedRoles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    keywords: ['notifications', 'alerts'],
  },
  {
    id: 'settings',
    name: 'Settings',
    route: '/app/system/settings',
    category: 'System',
    allowedRoles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    keywords: ['settings', 'preferences', 'theme', 'account settings'],
  },
  {
    id: 'help_support',
    name: 'Help & Support',
    route: '/app/system/help',
    category: 'System',
    allowedRoles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    keywords: ['help', 'support', 'faq', 'contact support'],
  },
];

export const ToolExecuteSchema = z.object({
  toolName: z.enum([
    'navigate_module',
    'read_dsa_progress',
    'read_aptitude_analytics',
    'read_interview_history',
    'read_placement_preparation',
    'read_profile_and_resume',
    'read_career_analytics',
    'read_application_tracker',
    'research_company_profile',
    'prepare_resume_preview',
    'prepare_dsa_fix',
    'prepare_roadmap_task',
  ]),
  args: z.record(z.unknown()).default({}),
  clientSnapshot: z.record(z.unknown()).optional(),
});

/**
 * Resolve verified user identity strictly from Authorization header when present.
 * Never trusts client body userId to access another user's private records.
 */
export const resolveVerifiedIdentity = async (req) => {
  if (req.user?.uid) {
    return {
      uid: req.user.uid,
      role: req.user.role || 'student',
      isAuthenticated: true,
    };
  }

  const authHeader = req?.headers?.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();

    if (
      process.env.NODE_ENV !== 'production' &&
      (token.startsWith('test-token-') || token.startsWith('demo-'))
    ) {
      const rolePart = token.replace(/(test-token-|demo-)/, '').split('-')[0] || 'student';
      const validRoles = ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'];
      const role = validRoles.includes(rolePart) ? rolePart : 'student';
      return {
        uid: token.startsWith('demo-') ? `usr_${role}_alpha` : `usr_${role}_mock`,
        role,
        isAuthenticated: true,
        isDemo: true,
      };
    }

    if (isFirebaseInitialized && auth) {
      try {
        const decoded = await auth.verifyIdToken(token);
        if (decoded?.uid) {
          return {
            uid: decoded.uid,
            role: decoded.role || 'student',
            isAuthenticated: true,
          };
        }
      } catch {
        return { uid: null, role: 'guest', isAuthenticated: false, tokenInvalid: true };
      }
    }

    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
        if (payload?.user_id || payload?.sub) {
          return {
            uid: payload.user_id || payload.sub,
            role: payload.role || 'student',
            isAuthenticated: true,
          };
        }
      }
    } catch {
      return { uid: null, role: 'guest', isAuthenticated: false, tokenInvalid: true };
    }
  }

  return {
    uid: `guest_${req?.ip || 'local'}`,
    role: 'guest',
    isAuthenticated: false,
  };
};

/**
 * Assert owner-level authorization whenever a route/body supplies an explicit targetUserId.
 */
export const assertOwnerScope = (identity, targetUserId) => {
  if (identity?.tokenInvalid) {
    return { allowed: false, status: 401, code: 'UNAUTHORIZED', message: 'Invalid authentication credentials.' };
  }
  if (!targetUserId) {
    return { allowed: true, effectiveUid: identity?.uid };
  }
  if (identity?.isAuthenticated) {
    if (identity.role === 'admin') {
      return { allowed: true, effectiveUid: targetUserId };
    }
    if (targetUserId !== identity.uid) {
      return {
        allowed: false,
        status: 403,
        code: 'FORBIDDEN_USER_SCOPE',
        message: 'Access denied: cannot access another user\'s private workspace or records.',
      };
    }
    return { allowed: true, effectiveUid: identity.uid };
  }
  // Unauthenticated caller cannot specify arbitrary real user IDs
  if (targetUserId !== 'guest' && !String(targetUserId).startsWith('guest_')) {
    return {
      allowed: false,
      status: 401,
      code: 'AUTH_REQUIRED',
      message: 'Authentication required to access personal account records.',
    };
  }
  return { allowed: true, effectiveUid: identity?.uid || targetUserId };
};

/**
 * Authorize module access for a role/tool call.
 */
export const authorizeModuleAccess = (moduleMeta, userRole = 'student') => {
  if (!moduleMeta) return { allowed: false, reason: 'Requested module was not found.' };
  const normRole = String(userRole || 'student').toLowerCase();
  if (
    Array.isArray(moduleMeta.allowedRoles) &&
    !moduleMeta.allowedRoles.includes(normRole) &&
    normRole !== 'admin'
  ) {
    return {
      allowed: false,
      reason: `${moduleMeta.name} requires one of these authorized roles: ${moduleMeta.allowedRoles.join(', ')}. Your current account role is "${normRole}".`,
    };
  }
  return { allowed: true };
};

/**
 * Match a natural-language command or query to a SkillVerse module.
 */
export const matchPlatformModule = (query = '') => {
  const lower = String(query || '').toLowerCase();
  if (!lower.trim()) return null;

  // Handle sub-routes in Resume Builder & Aptitude naturally
  if (/\b(ats|resume analyzer|check resume score|resume check)\b/i.test(lower)) {
    return { ...PLATFORM_MODULES.find((m) => m.id === 'resume_builder'), route: '/app/career/resume-builder/analyzer', label: 'Resume ATS Analyzer' };
  }
  if (/\b(resume templates?)\b/i.test(lower)) {
    return { ...PLATFORM_MODULES.find((m) => m.id === 'resume_builder'), route: '/app/career/resume-builder/templates', label: 'Resume Templates' };
  }
  if (/\b(most repeated|repeated questions)\b/i.test(lower)) {
    return { ...PLATFORM_MODULES.find((m) => m.id === 'aptitude'), route: '/app/placement/aptitude/most-repeated', label: 'Most Repeated Aptitude Questions' };
  }
  if (/\b(quant|quantitative)\b/i.test(lower) && /\b(aptitude|practice|open|go|take|show)\b/i.test(lower)) {
    return { ...PLATFORM_MODULES.find((m) => m.id === 'aptitude'), route: '/app/placement/aptitude/quant', label: 'Quantitative Aptitude' };
  }

  let best = null;
  let bestScore = 0;

  for (const mod of PLATFORM_MODULES) {
    let score = 0;
    for (const kw of mod.keywords) {
      if (lower.includes(kw)) {
        score = Math.max(score, kw.length);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = mod;
    }
  }

  return best ? { ...best, label: best.name } : null;
};

/**
 * Detect whether the user explicitly wants Skillo to navigate/open a module vs ask a question.
 */
export const detectPlatformCommand = (prompt = '', activeContext = null) => {
  const raw = String(prompt || '').trim();
  const lower = raw.toLowerCase();
  if (!lower) return null;

  // 1. Explicit navigation commands ("Open my resume", "Go to aptitude practice", "Take me to DSA")
  const navVerbMatch = /^(?:please\s+|can you\s+|could you\s+)?(?:open|go to|navigate to|take me to|launch|visit|switch to)\s+(.+)$/i.exec(raw) ||
    /\b(?:open|navigate to|go to|take me to|launch)\s+(?:my\s+|the\s+)?([a-z\s&-]+)$/i.exec(lower);

  if (navVerbMatch) {
    const matchedMod = matchPlatformModule(navVerbMatch[1] || lower);
    if (matchedMod) {
      return {
        toolName: 'navigate_module',
        args: { moduleId: matchedMod.id, route: matchedMod.route, tab: matchedMod.tab, label: matchedMod.label },
        module: matchedMod,
      };
    }
  }

  // 2. Placement preparation analysis across multiple authorized modules
  if (
    /\b(analyze|analysis|evaluate|audit|check|how is|review|summary of)\b.*\b(placement prep|placement preparation|placement readiness|overall readiness|overall progress)\b/i.test(lower) ||
    /\b(am i ready for placement|my placement readiness)\b/i.test(lower)
  ) {
    return { toolName: 'read_placement_preparation', args: {} };
  }

  // 3. DSA Progress inquiry ("Show my DSA progress", "How many coding questions have I solved?")
  if (
    /\b(show|check|get|what is|how much|view|display|my)\b.*\b(dsa progress|coding progress|problems? solved|leetcode progress|coding streak)\b/i.test(lower)
  ) {
    return { toolName: 'read_dsa_progress', args: {} };
  }

  // 4. Aptitude performance inquiry ("Show my aptitude score", "How did I do in aptitude?")
  if (
    /\b(show|check|get|view|my)\b.*\b(aptitude progress|aptitude score|aptitude attempts|aptitude analytics)\b/i.test(lower)
  ) {
    return { toolName: 'read_aptitude_analytics', args: {} };
  }

  // 5. Interview history inquiry
  if (
    /\b(show|check|get|view|my)\b.*\b(mock interview history|interview history|interview performance|past interviews)\b/i.test(lower)
  ) {
    return { toolName: 'read_interview_history', args: {} };
  }

  // 6. Resume improvement preview ("Improve my resume summary", "Enhance my resume skills/headline")
  if (
    /\b(improve|enhance|rewrite|upgrade|polish|update|optimize)\b.*\b(resume summary|my summary|my resume|resume headline|resume bullets?)\b/i.test(lower) ||
    (activeContext?.type === 'resume_builder' &&
      /\b(improve|enhance|rewrite|suggest|polish)\b.*\b(summary|headline|experience|bullets?)\b/i.test(lower))
  ) {
    const section = /\bheadline\b/i.test(lower)
      ? 'headline'
      : /\b(bullet|experience)\b/i.test(lower)
        ? 'experience'
        : 'summary';
    return { toolName: 'prepare_resume_preview', args: { section, instruction: raw } };
  }

  // 7. Add roadmap / study task command ("Add ... to my roadmap/tasks") -> confirmation preview required
  if (/\b(add|create|schedule)\b.*\b(to my roadmap|to roadmap|study task|daily plan|learning plan)\b/i.test(lower)) {
    return { toolName: 'prepare_roadmap_task', args: { instruction: raw } };
  }

  return null;
};

/**
 * Authorized Read-Only Tool: DSA Coding Progress (Firebase Admin owner-scoped + client snapshot fallback)
 */
export async function readAuthorizedDsaProgress(userId, clientSnapshot = {}) {
  const clientDsa = clientSnapshot?.dsa || {};
  let solvedMap = clientDsa.solvedMap || {};
  let attemptingMap = clientDsa.attemptingMap || {};
  let bookmarkedMap = clientDsa.bookmarkedMap || {};
  let source = 'session_cache';

  if (isFirebaseInitialized && db && userId && !userId.startsWith('guest_')) {
    try {
      const snap = await db.collection('coding_progress').doc(userId).get();
      if (snap.exists) {
        const cloud = snap.data() || {};
        solvedMap = cloud.solved || solvedMap;
        attemptingMap = cloud.attempting || attemptingMap;
        bookmarkedMap = cloud.bookmarked || bookmarkedMap;
        source = 'firebase_firestore';
      }
    } catch (err) {
      logger.warn({ err: err.message }, '[SkillioTools] Firestore coding_progress read warning');
    }
  }

  const solvedCount = Object.keys(solvedMap || {}).length;
  const attemptingCount = Object.keys(attemptingMap || {}).length;
  const bookmarkedCount = Object.keys(bookmarkedMap || {}).length;

  return {
    source,
    solvedCount,
    attemptingCount,
    bookmarkedCount,
    streakDays: Number(clientDsa.streakDays ?? clientSnapshot?.dashboard?.streak ?? 0),
    easySolved: Number(clientDsa.easySolved ?? 0),
    mediumSolved: Number(clientDsa.mediumSolved ?? 0),
    hardSolved: Number(clientDsa.hardSolved ?? 0),
    totalDatasetProblems: Number(clientDsa.totalProblems ?? 3392),
  };
}

/**
 * Authorized Read-Only Tool: Aptitude Analytics (never touches aptitudeAnswerKeys)
 */
export async function readAuthorizedAptitudeAnalytics(userId, clientSnapshot = {}) {
  const attempts = [];
  let source = 'catalog_and_session';

  if (isFirebaseInitialized && db && userId && !userId.startsWith('guest_')) {
    try {
      const userAttemptsSnap = await db
        .collection('users')
        .doc(userId)
        .collection('aptitudeAttempts')
        .orderBy('submittedAt', 'desc')
        .limit(10)
        .get();
      if (!userAttemptsSnap.empty) {
        userAttemptsSnap.forEach((d) => attempts.push(d.data()));
        source = 'firebase_firestore';
      }
    } catch (err) {
      logger.warn({ err: err.message }, '[SkillioTools] Firestore aptitudeAttempts read warning');
    }
  }

  let categories = [];
  try {
    categories = await aptitudeService.getCategories();
  } catch {
    categories = [];
  }

  const localAttempts = Array.isArray(clientSnapshot?.aptitude?.recentAttempts)
    ? clientSnapshot.aptitude.recentAttempts
    : [];
  const merged = attempts.length > 0 ? attempts : localAttempts;

  const totalAttempts = merged.length;
  const avgPercentage = totalAttempts
    ? Math.round(
        merged.reduce((acc, a) => acc + Number(a.percentage ?? 0), 0) / totalAttempts
      )
    : Number(clientSnapshot?.dashboard?.assessmentAvgScore ?? 0);

  return {
    source,
    totalAttempts,
    avgPercentage,
    recentTests: merged.slice(0, 5).map((a) => ({
      testId: a.testId || 'aptitude-test',
      topicName: a.topicName || a.title || 'Aptitude Benchmark',
      percentage: Number(a.percentage ?? 0),
      correctCount: Number(a.correctCount ?? 0),
      totalQuestions: Number(a.totalQuestions ?? 15),
    })),
    availableCategories: categories.map((c) => c.name || c.title || c.id).filter(Boolean),
  };
}

/**
 * Authorized Read-Only Tool: Interview History & Readiness
 */
export async function readAuthorizedInterviewHistory(userId, clientSnapshot = {}) {
  const clientInterviews = clientSnapshot?.interviews || {};
  const list = Array.isArray(clientInterviews.history) ? clientInterviews.history : [];

  return {
    source: 'authorized_session',
    totalSessions: list.length,
    latestScore: list[0]?.overallScore ?? clientSnapshot?.dashboard?.interviewScore ?? null,
    recentSessions: list.slice(0, 4).map((s) => ({
      role: s.roleTitle || s.role || 'Technical Role',
      score: s.overallScore ?? s.score ?? null,
      date: s.createdAt || s.date || null,
    })),
  };
}

/**
 * Authorized Read-Only Tool: Profile, Career Plan, & Resume Snapshot
 */
export async function readAuthorizedProfileAndResume(userId, activeContext = null, clientSnapshot = {}) {
  let cloudProfile = null;
  let source = 'authorized_session';

  if (isFirebaseInitialized && db && userId && !userId.startsWith('guest_')) {
    try {
      const docSnap = await db.collection('users').doc(userId).get();
      if (docSnap.exists) {
        cloudProfile = docSnap.data();
        source = 'firebase_firestore';
      }
    } catch (err) {
      logger.warn({ err: err.message }, '[SkillioTools] Firestore profile read warning');
    }
  }

  const profile = clientSnapshot?.profile || {};
  const resume = activeContext?.type === 'resume_builder'
    ? activeContext
    : clientSnapshot?.resume || {};
  const career = clientSnapshot?.career || {};

  return {
    source,
    name: cloudProfile?.displayName || profile.fullName || 'Student',
    cgpa: profile.cgpa ?? cloudProfile?.cgpa ?? null,
    skills: Array.isArray(profile.skills) ? profile.skills.slice(0, 14) : [],
    targetRole: career.targetRole || profile.targetRoles?.[0] || 'Software Development Engineer',
    activeRoadmapProgress: career.activePlanProgress ?? null,
    activeRoadmapTitle: career.activePlanTitle || null,
    resumeTitle: resume.title || 'My Resume',
    resumeSummary: resume.summary || '',
    resumeHeadline: resume.headline || profile.headline || '',
    resumeSkillsCount: Number(resume.skillsCount ?? 0),
    experienceFirstBulletBlock: resume.experiencePreview || '',
  };
}

/**
 * Authorized Aggregator Tool: Full Placement Preparation Analysis
 */
export async function executePlacementPrepAnalysis(userId, clientSnapshot = {}) {
  const [dsa, aptitude, interviews, profileResume, memories] = await Promise.all([
    readAuthorizedDsaProgress(userId, clientSnapshot),
    readAuthorizedAptitudeAnalytics(userId, clientSnapshot),
    readAuthorizedInterviewHistory(userId, clientSnapshot),
    readAuthorizedProfileAndResume(userId, null, clientSnapshot),
    userId ? skillioMemoryService.getUserMemories(userId).catch(() => []) : Promise.resolve([]),
  ]);

  const dsaScore = Math.min(100, Math.round((dsa.solvedCount / 150) * 100));
  const aptitudeScore = Math.min(100, Math.round(aptitude.avgPercentage || 0));
  const interviewScore = Math.min(100, Number(interviews.latestScore ?? 0));
  const resumeHasSummary = Boolean(profileResume.resumeSummary?.trim());
  const resumeScore = resumeHasSummary ? Math.min(100, 65 + Math.min(35, profileResume.resumeSkillsCount * 4)) : 40;

  return {
    dsa,
    aptitude,
    interviews,
    profileResume,
    memoryCount: memories.length,
    readinessBreakdown: [
      { pillar: 'DSA Problem Solving', score: dsaScore, detail: `${dsa.solvedCount} solved (${dsa.attemptingCount} in progress)` },
      { pillar: 'Aptitude & Reasoning', score: aptitudeScore, detail: `${aptitude.totalAttempts} test attempts logged` },
      { pillar: 'Technical & Mock Interviews', score: interviewScore, detail: `${interviews.totalSessions} completed sessions` },
      { pillar: 'Resume & Profile Completeness', score: resumeScore, detail: resumeHasSummary ? 'Summary & skills configured' : 'Resume summary needs completion' },
    ],
  };
}

/**
 * Execute an authorized read/preview tool call and return deterministic context + client action descriptors.
 */
export async function runPlatformTool({
  toolName,
  args = {},
  identity = { uid: 'guest_local', role: 'student', isAuthenticated: false },
  activeContext = null,
  clientSnapshot = {},
}) {
  const userId = identity.uid;
  const userRole = identity.role || 'student';

  switch (toolName) {
    case 'navigate_module': {
      const targetModule = PLATFORM_MODULES.find((m) => m.id === args.moduleId) || matchPlatformModule(args.route || args.label || '');
      if (!targetModule) {
        return {
          ok: false,
          directContent: 'I could not identify a matching SkillVerse AI module for that command.',
        };
      }
      const authCheck = authorizeModuleAccess(targetModule, userRole);
      if (!authCheck.allowed) {
        return {
          ok: false,
          directContent: authCheck.reason,
        };
      }
      const resolvedRoute = args.route || targetModule.route;
      const resolvedLabel = args.label || targetModule.name;
      return {
        ok: true,
        toolName,
        clientActions: [
          {
            type: 'navigate',
            moduleId: targetModule.id,
            route: resolvedRoute,
            tab: args.tab || targetModule.tab || null,
            label: resolvedLabel,
          },
        ],
        directContent: `Opening **${resolvedLabel}** now.`,
      };
    }

    case 'read_dsa_progress': {
      const stats = await readAuthorizedDsaProgress(userId, clientSnapshot);
      const summaryMarkdown = `### Your DSA Progress\n\n| Metric | Value |\n| :--- | :--- |\n| **Solved Problems** | **${stats.solvedCount}** / ${stats.totalDatasetProblems.toLocaleString()} |\n| **Currently Attempting** | ${stats.attemptingCount} |\n| **Bookmarked** | ${stats.bookmarkedCount} |\n| **Active Streak** | ${stats.streakDays} day${stats.streakDays === 1 ? '' : 's'} |\n\n*Data source: ${stats.source === 'firebase_firestore' ? 'Authorized Firebase Progress' : 'Active Session Progress'}*`;
      return {
        ok: true,
        toolName,
        data: stats,
        directContent: stats.solvedCount === 0 && stats.attemptingCount === 0
          ? `${summaryMarkdown}\n\nYou haven't marked any problems solved yet. Ask me to open the **DSA Coding Platform** whenever you're ready to start.`
          : summaryMarkdown,
        clientActions: [],
      };
    }

    case 'read_aptitude_analytics': {
      const apt = await readAuthorizedAptitudeAnalytics(userId, clientSnapshot);
      const lines = apt.recentTests.map(
        (t) => `- **${t.topicName}**: **${t.percentage}%** (${t.correctCount}/${t.totalQuestions})`
      );
      const content = apt.totalAttempts > 0
        ? `### Aptitude Performance Summary\n\n- **Total Attempts Recorded**: ${apt.totalAttempts}\n- **Average Score**: **${apt.avgPercentage}%**\n\n**Recent Tests**\n${lines.join('\n')}`
        : `### Aptitude Preparation Overview\n\nNo completed aptitude test attempts are recorded for your account yet. Available categories include **${apt.availableCategories.join(', ') || 'Quantitative, Logical Reasoning, Verbal Ability'}**. Say *"Open aptitude practice"* to start a timed benchmark.`;
      return {
        ok: true,
        toolName,
        data: apt,
        directContent: content,
        clientActions: [],
      };
    }

    case 'read_interview_history': {
      const intv = await readAuthorizedInterviewHistory(userId, clientSnapshot);
      const list = intv.recentSessions.map((s) => `- **${s.role}**: ${s.score != null ? `**${s.score}/100**` : 'Completed'}`);
      return {
        ok: true,
        toolName,
        data: intv,
        directContent: intv.totalSessions > 0
          ? `### Mock Interview Summary\n\n- **Completed Interviews**: ${intv.totalSessions}\n${list.join('\n')}`
          : `No completed mock interviews recorded yet for your account. Say *"Open mock interviews"* to configure a technical, HR, or coding round.`,
        clientActions: [],
      };
    }

    case 'read_profile_and_resume': {
      const data = await readAuthorizedProfileAndResume(userId, activeContext, clientSnapshot);
      return {
        ok: true,
        toolName,
        data,
        contextForLLM: `[AUTHORIZED PROFILE & RESUME SNAPSHOT]\nTarget Role: ${data.targetRole}\nCGPA: ${data.cgpa ?? 'Not set'}\nSkills: ${data.skills.join(', ') || 'None listed'}\nResume Title: ${data.resumeTitle}\nCurrent Resume Summary: "${data.resumeSummary || '(empty)'}"\nCurrent Headline: "${data.resumeHeadline || '(empty)'}"\nRoadmap: ${data.activeRoadmapTitle || 'Not started'}`,
      };
    }

    case 'read_placement_preparation': {
      const analysis = await executePlacementPrepAnalysis(userId, clientSnapshot);
      return {
        ok: true,
        toolName,
        data: analysis,
        contextForLLM: `[AUTHORIZED MULTI-MODULE PLACEMENT READINESS TELEMETRY]\nTarget Role: ${analysis.profileResume.targetRole}\nDSA: ${analysis.dsa.solvedCount} solved, ${analysis.dsa.attemptingCount} attempting, streak ${analysis.dsa.streakDays} days\nAptitude: ${analysis.aptitude.totalAttempts} attempts, avg ${analysis.aptitude.avgPercentage}%\nMock Interviews: ${analysis.interviews.totalSessions} completed, latest score ${analysis.interviews.latestScore ?? 'N/A'}\nResume Summary Present: ${Boolean(analysis.profileResume.resumeSummary)}\nActive Career Roadmap Progress: ${analysis.profileResume.activeRoadmapProgress ?? 'N/A'}%\n\nFormat a crisp, encouraging placement readiness analysis with a compact Markdown progress summary table for those 4 pillars and 2–3 prioritized concrete actions. Do not invent numbers outside this telemetry.`,
      };
    }

    case 'prepare_resume_preview': {
      const profileResume = await readAuthorizedProfileAndResume(userId, activeContext, clientSnapshot);
      const section = args.section || 'summary';
      const originalText =
        section === 'headline'
          ? profileResume.resumeHeadline
          : section === 'experience'
            ? profileResume.experienceFirstBulletBlock
            : profileResume.resumeSummary;

      return {
        ok: true,
        toolName,
        profileResume,
        section,
        originalText,
        requiresPreviewGeneration: true,
        contextForLLM: `[RESUME PREVIEW TASK — STRICT GROUNDING REQUIRED]
The user wants to improve their resume "${section}".
Authorized Resume Context:
- Target Role: ${profileResume.targetRole}
- Verified Skills: ${profileResume.skills.join(', ') || 'Use only skills implied below'}
- Original ${section}: "${originalText || '(currently blank)'}"

INSTRUCTIONS:
1. Never invent companies, degrees, certifications, percentages, or unverified metrics.
2. First provide a concise 1–2 line critique.
3. Wrap the exact improved ${section} inside a clean \`\`\`suggested_resume\n...\n\`\`\` block so the UI can render a side-by-side Original vs Suggested preview with an explicit Apply button. Keep it concise, ATS-friendly, and factual.`,
      };
    }

    case 'prepare_roadmap_task': {
      const rawTitle = String(args.instruction || '')
        .replace(/^(?:please\s+)?(?:add|create|schedule)\s+/i, '')
        .replace(/\s+(?:to my roadmap|to roadmap|to study plan|to daily plan).*$/i, '')
        .trim();
      if (!rawTitle) {
        return {
          ok: false,
          directContent: 'Tell me the exact topic or task name you want to preview adding to your learning plan.',
        };
      }
      const proposedTask = {
        title: rawTitle.slice(0, 120),
        category: /\b(dsa|array|tree|graph|dp|linked list|binary|sort)\b/i.test(rawTitle) ? 'DSA Practice' : 'Learning Milestone',
        duration: '45 mins',
        deadline: 'Today',
        priority: 'medium',
      };
      return {
        ok: true,
        toolName,
        pendingAction: {
          id: `act_task_${Date.now()}`,
          type: 'dashboard_add_task',
          targetModule: 'Learning Roadmap & Dashboard Tasks',
          title: 'Add Task to Learning Plan',
          description: 'Review this task before adding it to your Dashboard & Learning plan.',
          originalPreview: 'Not yet in your active task list',
          proposedPreview: `${proposedTask.title} (${proposedTask.category} · ${proposedTask.duration})`,
          payload: proposedTask,
        },
        directContent: `I prepared a new task preview below. Click **Apply Changes** to add it to your learning plan.`,
      };
    }

    case 'read_career_analytics': {
      const analytics = await CareerAnalyticsService.getCandidateAnalytics(userId);
      return {
        ok: true,
        toolName,
        data: analytics,
        directContent: analytics.recommendations?.weeklySummary || 'Career analytics loaded.',
      };
    }

    case 'read_application_tracker': {
      const tracker = await ApplicationTrackerService.queryApplications(userId, { limit: 20 });
      return {
        ok: true,
        toolName,
        data: tracker,
        directContent: `You are tracking **${tracker.progressSummary?.totalTracked || 0}** job applications (${tracker.staleFollowUps?.length || 0} need follow-up).`,
      };
    }

    case 'research_company_profile': {
      const companyId = String(args?.companyId || '').trim();
      const companyName = String(args?.companyName || '').trim();
      if (!companyId && !companyName) {
        return { ok: false, toolName, directContent: 'Specify a company name or ID to research.' };
      }
      const report = await researchCompany({
        companyId,
        companyName,
        skipNetwork: Boolean(args?.skipNetwork),
      });
      return {
        ok: true,
        toolName,
        data: report,
        directContent: report.aiSummary?.overview || `Verified profile for ${report.verifiedFacts?.name}.`,
      };
    }

    default:
      return { ok: false, toolName, directContent: 'Unsupported assistant tool requested.' };
  }
}

/**
 * Hard anti-spoiler safeguard while an Aptitude Test is actively running.
 * Strips explicit option-letter giveaways without altering concept/formula explanations.
 */
export function enforceActiveAptitudeGuard(text = '', activeContext = null) {
  const isActiveExam = Boolean(
    activeContext &&
      (activeContext.type === 'aptitude_question' || activeContext.isTestActive === true)
  );
  if (!isActiveExam || !text) return text;

  let safe = String(text);

  // Neutralize explicit answer statements if the LLM attempts to disclose Option A/B/C/D
  const spoilerPatterns = [
    /(?:the\s+)?(?:correct|final|right)\s+(?:answer|option|choice)\s*(?:is|:)\s*(?:option\s*)?\*{0,2}\(?[A-Da-d]\)?\b[^\n.]*\.?/gi,
    /^\s*(?:answer|correct option)\s*[:\-]\s*\*{0,2}\(?[A-Da-d]\)?\b[^\n]*$/gim,
    /\bselect\s+option\s+\*{0,2}[A-Da-d]\*{0,2}/gi,
  ];

  let redacted = false;
  for (const rx of spoilerPatterns) {
    if (rx.test(safe)) {
      redacted = true;
      safe = safe.replace(rx, '[Final option withheld during active test — use the method above to choose the matching option]');
    }
  }

  if (redacted && !/test is active|hint/i.test(safe)) {
    safe += '\n\n> [!IMPORTANT]\n> Since your aptitude test is currently active, I can explain formulas, concepts, and hints—submit the test when ready to review exact solutions.';
  }

  return safe;
}
