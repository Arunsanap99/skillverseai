/**
 * SkillVerse AI — Deterministic Career Digital Twin & Predictive Intelligence Engine
 *
 * Pure, explainable calculations grounded strictly in real student records.
 * No fabricated accuracy metrics, job guarantees, or synthetic scores.
 */

const HOURS_PER_DAY_MAP = {
  '1-2': 1.5,
  '2-4': 3,
  '4-6': 5,
  '6+': 6,
};

export const parseDailyStudyHours = (value) => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.min(12, Math.max(0.5, value));
  }
  const str = String(value || '').trim();
  const match = Object.keys(HOURS_PER_DAY_MAP).find((k) => str.includes(k));
  if (match) return HOURS_PER_DAY_MAP[match];
  const numeric = Number.parseFloat(str);
  return Number.isFinite(numeric) && numeric > 0 ? Math.min(12, Math.max(0.5, numeric)) : 2;
};

/**
 * Builds the live Career Digital Twin snapshot from existing SkillVerse stores.
 */
export const computeCareerDigitalTwin = ({
  studentProfile = {},
  careerPreferences = {},
  isAssessmentCompleted = false,
  stats = {},
  tasks = [],
  milestones = [],
  dailyHours = '2-4 hours/day',
} = {}) => {
  const skills = Array.isArray(studentProfile.skills) ? studentProfile.skills : [];
  const verifiedSkills = skills.filter((s) => s.verified);
  const projects = Array.isArray(studentProfile.projects) ? studentProfile.projects : [];
  const experiences = Array.isArray(studentProfile.experiences) ? studentProfile.experiences : [];
  const completedTasks = (Array.isArray(tasks) ? tasks : []).filter((t) => t.completed);
  const completedMilestones = (Array.isArray(milestones) ? milestones : []).filter(
    (m) => m.status === 'Completed' || Number(m.progress) >= 100
  );

  return {
    targetRole: careerPreferences?.targetRoles?.[0] || 'Not set',
    education: studentProfile.education?.degree || 'Not specified',
    verifiedSkillCount: verifiedSkills.length,
    totalSkillCount: skills.length,
    dsaSolved: Number.isFinite(stats?.solved) ? stats.solved : 0,
    aptitudeTests: Number.isFinite(stats?.tests) ? stats.tests : 0,
    aptitudeAverage: Number.isFinite(stats?.average) ? stats.average : null,
    streakDays: Number.isFinite(stats?.streak) ? stats.streak : 0,
    projectCount: projects.length,
    experienceCount: experiences.length,
    completedTasks: completedTasks.length,
    totalTasks: Array.isArray(tasks) ? tasks.length : 0,
    completedMilestones: completedMilestones.length,
    totalMilestones: Array.isArray(milestones) ? milestones.length : 0,
    assessmentCompleted: Boolean(isAssessmentCompleted),
    hasResumeEvidence: Boolean(
      studentProfile.resumeUrl || studentProfile.personalInfo?.summary || projects.length >= 2
    ),
    dailyStudyHours: parseDailyStudyHours(dailyHours),
  };
};

/**
 * Computes explainable predictive intelligence:
 * - Estimated weeks to reach target readiness (transparent rate formula, not a guarantee)
 * - Learning stagnation signal based on recent task completion timestamps
 * - Skill improvement forecast for missing/developing competencies
 * - Ranked next-best-action recommendations
 */
export const computePredictiveIntelligence = ({
  totalReadiness = 0,
  targetReadiness = 80,
  skillGap = {},
  digitalTwin = {},
  tasks = [],
  now = new Date(),
} = {}) => {
  const safeReadiness = Math.max(0, Math.min(100, Number(totalReadiness) || 0));
  const safeTarget = Math.max(safeReadiness, Math.min(100, Number(targetReadiness) || 80));
  const gapPoints = Math.max(0, safeTarget - safeReadiness);
  const dailyHours = parseDailyStudyHours(digitalTwin.dailyStudyHours);

  // Transparent pacing assumption: ~1.2 readiness pts gained per focused hour of weekly milestone work
  // bounded conservatively by skill gaps and study hours.
  const weeklyHours = dailyHours * 5;
  const ptsPerWeek = Math.max(3, Math.round(weeklyHours * 0.6));
  const estimatedWeeks = gapPoints === 0 ? 0 : Math.ceil(gapPoints / ptsPerWeek);

  // Stagnation detection: look at tasks completed in the last 7 days
  const sevenDaysAgoMs = new Date(now).getTime() - 7 * 24 * 60 * 60 * 1000;
  const recentCompleted = (Array.isArray(tasks) ? tasks : []).filter((t) => {
    if (!t?.completed || !t?.completedAt) return false;
    const ts = Date.parse(t.completedAt);
    return Number.isFinite(ts) && ts >= sevenDaysAgoMs;
  });

  const streakDays = Number(digitalTwin.streakDays) || 0;
  const isStagnating = recentCompleted.length === 0 && streakDays === 0;
  const stagnationReason = isStagnating
    ? 'No completed learning tasks or active study streak recorded in the past 7 days.'
    : null;

  // Skill improvement forecast from real skill-gap output
  const missingList = (skillGap?.missing || []).map((s) => (typeof s === 'string' ? s : s.name)).filter(Boolean);
  const weakList = (skillGap?.needsImprovement || []).map((s) => (typeof s === 'string' ? s : s.name)).filter(Boolean);

  const skillForecast = [
    ...missingList.slice(0, 3).map((skill) => ({
      skill,
      status: 'missing',
      estimatedWeeks: Math.max(1, Math.ceil(12 / Math.max(3, weeklyHours * 0.4))),
    })),
    ...weakList.slice(0, 2).map((skill) => ({
      skill,
      status: 'developing',
      estimatedWeeks: Math.max(1, Math.ceil(6 / Math.max(3, weeklyHours * 0.4))),
    })),
  ];

  // Ranked next-best-action recommendations grounded in real gaps
  const nextActions = [];
  if (!digitalTwin.assessmentCompleted) {
    nextActions.push({
      id: 'assessment',
      priority: 'high',
      title: 'Complete Career Assessment',
      reason: 'Calibrates role recommendations using your actual preferences and strengths.',
      tab: 'assessment',
      cta: 'Start assessment',
    });
  }
  if (missingList.length > 0) {
    nextActions.push({
      id: 'top-gap',
      priority: 'high',
      title: `Close gap: ${missingList[0]}`,
      reason: `Highest-priority missing competency for ${digitalTwin.targetRole || 'your target role'}.`,
      tab: 'gap-analysis',
      cta: 'Open skill gap',
    });
  }
  if ((digitalTwin.dsaSolved || 0) < 30) {
    nextActions.push({
      id: 'dsa',
      priority: 'medium',
      title: 'Build DSA problem momentum',
      reason: `${digitalTwin.dsaSolved || 0} problems solved so far. Consistent practice raises coding readiness.`,
      to: '/app/learning/dsa-platform',
      cta: 'Practice DSA',
    });
  }
  if ((digitalTwin.projectCount || 0) < 2) {
    nextActions.push({
      id: 'project',
      priority: 'medium',
      title: 'Ship a deployed portfolio project',
      reason: `${digitalTwin.projectCount || 0} documented project(s). Aim for 2+ with live links.`,
      to: '/app/career/portfolio-builder',
      cta: 'Open portfolio',
    });
  }
  if (!digitalTwin.hasResumeEvidence) {
    nextActions.push({
      id: 'resume',
      priority: 'medium',
      title: 'Add resume summary evidence',
      reason: 'Missing resume evidence lowers your ATS and readiness score.',
      to: '/app/career/resume-builder',
      cta: 'Open resume builder',
    });
  }

  return {
    gapPoints,
    estimatedWeeks,
    weeklyPacePts: ptsPerWeek,
    dailyStudyHours: dailyHours,
    recentCompletedTasks: recentCompleted.length,
    isStagnating,
    stagnationReason,
    skillForecast,
    nextActions: nextActions.slice(0, 4),
    disclaimer: 'Estimate based on current study pace and documented evidence; not a job guarantee.',
  };
};

// ==========================================
// PHASE 3: ADVANCED CAREER SCENARIO SIMULATOR
// ==========================================

export const SCENARIO_PRESETS = [
  {
    id: 'fullstack-vs-ai',
    label: 'Full Stack vs AI Engineer',
    optionA: {
      name: 'Full Stack Developer',
      skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'REST APIs', 'Git', 'Docker'],
      focus: 'End-to-end web products and scalable APIs',
      baseWeeks: 14,
    },
    optionB: {
      name: 'AI / ML Engineer',
      skills: ['Python', 'Linear Algebra', 'NumPy', 'Pandas', 'Scikit-Learn', 'PyTorch', 'MLOps'],
      focus: 'Model training, data pipelines, and applied ML/LLMs',
      baseWeeks: 22,
    },
  },
  {
    id: 'java-vs-python',
    label: 'Java vs Python Developer',
    optionA: {
      name: 'Java Developer',
      skills: ['Java', 'OOP', 'Spring Boot', 'SQL', 'JPA', 'Microservices', 'JUnit'],
      focus: 'Enterprise backends, banking systems, and high-concurrency services',
      baseWeeks: 14,
    },
    optionB: {
      name: 'Python Developer',
      skills: ['Python', 'FastAPI', 'Django', 'SQL', 'Pytest', 'Automation', 'Docker'],
      focus: 'APIs, data automation, scripting, and AI-adjacent services',
      baseWeeks: 12,
    },
  },
  {
    id: 'dsa-vs-projects',
    label: 'DSA-Focused vs Project-Focused',
    optionA: {
      name: 'DSA-Focused Prep',
      skills: ['Arrays', 'Sliding Window', 'Trees', 'Graphs', 'Dynamic Programming', 'Complexity Analysis'],
      focus: 'Coding assessments and product-company interview rounds',
      baseWeeks: 10,
    },
    optionB: {
      name: 'Project-Focused Prep',
      skills: ['System Design', 'Full-Stack Deployment', 'Testing', 'CI/CD', 'Documentation', 'Git'],
      focus: 'Portfolio proof, startup hiring, and practical engineering',
      baseWeeks: 10,
    },
  },
  {
    id: '3m-vs-6m',
    label: '3-Month vs 6-Month Plan',
    optionA: {
      name: '3-Month Intensive',
      skills: ['Core DSA', '1 Flagship Project', 'ATS Resume', 'Core CS', 'Mock Interviews'],
      focus: 'High daily intensity (~4-5 hrs/day) for imminent drives',
      baseWeeks: 12,
    },
    optionB: {
      name: '6-Month Balanced',
      skills: ['Deep DSA', '2 Deployed Projects', 'System Design', 'ATS Resume', 'Mock Interviews', 'Open Source'],
      focus: 'Sustainable pace (~2 hrs/day) with deeper mastery',
      baseWeeks: 24,
    },
  },
];

const normalizeSkillName = (s) => String(typeof s === 'string' ? s : s?.name || '').trim().toLowerCase();

/**
 * Deterministically compares two career scenarios against the student's real skill set.
 */
export const compareCareerScenarios = ({ optionA, optionB, studentSkills = [], dailyStudyHours = 2 } = {}) => {
  const owned = new Set(
    (Array.isArray(studentSkills) ? studentSkills : []).map(normalizeSkillName).filter(Boolean)
  );
  const hours = parseDailyStudyHours(dailyStudyHours);
  const paceFactor = Math.max(0.6, Math.min(1.6, 2.5 / hours));

  const evaluate = (opt) => {
    const req = Array.isArray(opt?.skills) ? opt.skills : [];
    const overlap = req.filter((sk) => owned.has(normalizeSkillName(sk)));
    const missing = req.filter((sk) => !owned.has(normalizeSkillName(sk)));
    const overlapPct = req.length ? Math.round((overlap.length / req.length) * 100) : 0;
    const missingRatio = req.length ? missing.length / req.length : 1;
    const estimatedWeeks = Math.max(2, Math.round((opt?.baseWeeks || 12) * Math.max(0.45, missingRatio) * paceFactor));
    return {
      name: opt?.name || 'Scenario',
      focus: opt?.focus || '',
      required: req,
      overlap,
      missing,
      overlapPct,
      estimatedWeeks,
      recommendedAction: missing.length
        ? `Prioritize ${missing.slice(0, 2).join(' and ')} first.`
        : 'Strong overlap — focus on projects and mock interviews.',
    };
  };

  const a = evaluate(optionA);
  const b = evaluate(optionB);
  const readinessDelta = a.overlapPct - b.overlapPct;

  return {
    optionA: a,
    optionB: b,
    readinessDelta,
    summary:
      readinessDelta === 0
        ? 'Both scenarios have equal skill overlap right now. Choose based on long-term interest and time available.'
        : readinessDelta > 0
          ? `${a.name} currently aligns ${readinessDelta} pts closer to your existing skills (~${a.estimatedWeeks} wk vs ~${b.estimatedWeeks} wk estimate).`
          : `${b.name} currently aligns ${Math.abs(readinessDelta)} pts closer to your existing skills (~${b.estimatedWeeks} wk vs ~${a.estimatedWeeks} wk estimate).`,
    uncertaintyNote: 'Preparation timelines are deterministic estimates based on skill overlap and study pace, not guaranteed outcomes.',
  };
};

// ==========================================
// PHASE 4: AUTONOMOUS MENTOR WEEKLY PROPOSAL
// ==========================================

/**
 * Generates a confirmation-gated weekly action plan proposal from the Digital Twin & predictive insights.
 * Never mutates state or calls external APIs.
 */
export const buildWeeklyMentorProposal = ({ digitalTwin = {}, predictive = {}, language = 'en' } = {}) => {
  const topGap = predictive?.skillForecast?.[0]?.skill;
  const tasks = [];

  if (topGap) {
    tasks.push({
      id: `prop-gap`,
      title: `Study & practice: ${topGap}`,
      category: 'Skill Gap',
      duration: '4h',
      priority: 'High',
      reason: `Targets your top missing/developing competency for ${digitalTwin.targetRole || 'your target role'}.`,
    });
  }
  tasks.push({
    id: `prop-dsa`,
    title: 'Solve 5 targeted DSA problems (Arrays/Trees/DP)',
    category: 'DSA',
    duration: '5h',
    priority: 'High',
    reason: `Builds on your current ${digitalTwin.dsaSolved || 0} solved problem(s).`,
  });
  if ((digitalTwin.projectCount || 0) < 2) {
    tasks.push({
      id: `prop-proj`,
      title: 'Advance portfolio project milestone & deploy preview',
      category: 'Project',
      duration: '4h',
      priority: 'Medium',
      reason: `Currently ${digitalTwin.projectCount || 0} project(s) documented; aim for 2+.`,
    });
  }
  tasks.push({
    id: `prop-mock`,
    title: 'Complete 1 AI Mock Interview & review feedback',
    category: 'Interview',
    duration: '1.5h',
    priority: 'Medium',
    reason: 'Strengthens verbal explanation and placement confidence.',
  });

  const headline =
    language === 'hi'
      ? 'आपका साप्ताहिक एक्शन प्लान प्रीव्यू (पुष्टि आवश्यक)'
      : language === 'hinglish'
        ? 'Aapka Weekly Action Plan Preview (confirm karne ke baad add hoga)'
        : 'Proposed Weekly Action Plan (requires confirmation)';

  return {
    headline,
    language,
    tasks,
    requiresConfirmation: true,
    generatedAt: new Date().toISOString(),
  };
};

// ==========================================
// PHASE 5: HISTORICAL READINESS SNAPSHOTS
// ==========================================

/**
 * Inserts or updates today's readiness snapshot (deduplicated by YYYY-MM-DD).
 * Retains up to 90 daily snapshots.
 */
export const upsertDailySnapshot = (existing = [], snapshot = {}, maxEntries = 90) => {
  const date = snapshot?.date;
  if (!date || !Number.isFinite(Number(snapshot?.readiness))) return Array.isArray(existing) ? existing : [];
  const normalized = {
    date,
    readiness: Math.max(0, Math.min(100, Math.round(Number(snapshot.readiness)))),
    verifiedSkills: Number(snapshot.verifiedSkills) || 0,
    dsaSolved: Number(snapshot.dsaSolved) || 0,
    tasksCompleted: Number(snapshot.tasksCompleted) || 0,
    updatedAt: snapshot.updatedAt || new Date().toISOString(),
  };
  const filtered = (Array.isArray(existing) ? existing : []).filter((s) => s?.date !== date);
  return [...filtered, normalized]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .slice(-maxEntries);
};

/**
 * Computes 7-day and 30-day readiness deltas, skill trend, and consistency insights.
 */
export const computeReadinessTrends = (snapshots = []) => {
  const list = (Array.isArray(snapshots) ? snapshots : [])
    .filter((s) => s?.date && Number.isFinite(Number(s?.readiness)))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  if (list.length === 0) {
    return { count: 0, latest: null, delta7d: null, delta30d: null, skillDelta: 0, consistencyPct: 0 };
  }

  const latest = list[list.length - 1];
  const latestMs = Date.parse(`${latest.date}T00:00:00Z`);

  const findBaseline = (daysBack) => {
    const targetMs = latestMs - daysBack * 24 * 60 * 60 * 1000;
    const candidates = list.filter((s) => Date.parse(`${s.date}T00:00:00Z`) <= targetMs);
    return candidates.length ? candidates[candidates.length - 1] : list.length > 1 ? list[0] : null;
  };

  const base7 = findBaseline(7);
  const base30 = findBaseline(30);
  const delta7d = base7 ? latest.readiness - base7.readiness : null;
  const delta30d = base30 ? latest.readiness - base30.readiness : null;
  const skillDelta = list.length > 1 ? latest.verifiedSkills - list[0].verifiedSkills : 0;

  const recent7 = list.filter((s) => Date.parse(`${s.date}T00:00:00Z`) >= latestMs - 6 * 24 * 60 * 60 * 1000);
  const consistencyPct = Math.round((recent7.length / 7) * 100);

  return {
    count: list.length,
    latest,
    delta7d,
    delta30d,
    skillDelta,
    consistencyPct,
  };
};

/**
 * Filters out proposed mentor tasks whose normalized titles already exist in the Study Planner
 * or appear twice in the same proposal batch.
 */
export const dedupeProposedTasks = (proposedTasks = [], existingTasks = []) => {
  const existingTitles = new Set(
    (Array.isArray(existingTasks) ? existingTasks : [])
      .map((t) => String(t?.title || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const result = [];
  for (const task of Array.isArray(proposedTasks) ? proposedTasks : []) {
    const key = String(task?.title || '').trim().toLowerCase();
    if (!key || existingTitles.has(key)) continue;
    existingTitles.add(key);
    result.push(task);
  }
  return result;
};
