import { callGeminiStudy, logStudyActivity, queryStudyChunks, studyRepository } from './studyStudio.service.js';
import { getLearningTrackerSummary } from './studyStudioPhase2.service.js';
import { env } from '../config/env.js';

const SUBJECT_PALETTE = [
  '#6D4AFF',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function pickSubjectColor(subject = '', idx = 0) {
  const s = String(subject || '').toLowerCase();
  if (/data\s*struct|dsa|algo|code|java|python/.test(s)) return '#6D4AFF';
  if (/dbms|sql|database/.test(s)) return '#0EA5E9';
  if (/os|operating|network|cn/.test(s)) return '#14B8A6';
  if (/aptitude|quant|logical|tcs|nqt/.test(s)) return '#F59E0B';
  if (/interview|comm|english|hr/.test(s)) return '#EC4899';
  return SUBJECT_PALETTE[Math.abs(idx) % SUBJECT_PALETTE.length];
}

export function parseTimeToMinutes(hhmm = '17:00') {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return 17 * 60;
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return h * 60 + min;
}

export function minutesToTimeStr(totalMin = 1020) {
  const clamped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function inferModuleResourceType(title = '', typeHint = '') {
  const combined = `${typeHint} ${title}`.toLowerCase();
  if (/flashcard|fsrs|spaced\s*rep|card/.test(combined)) return 'flashcards';
  if (/quiz|test|assessment|mcq/.test(combined)) return 'quiz';
  if (/video|lecture|youtube|watch/.test(combined)) return 'videos';
  if (/dsa|coding|leetcode|array|tree|graph|dp|recursion|binary\s*search/.test(combined)) return 'coding';
  if (/aptitude|quant|logical|verbal|nqt|tcs/.test(combined)) return 'aptitude';
  if (/interview|mock/.test(combined)) return 'interview';
  if (/comm|speak|grammar|hr/.test(combined)) return 'communication';
  if (/pdf|book|chapter|doc/.test(combined)) return 'workspace';
  if (/research/.test(combined)) return 'research';
  return 'notes';
}

function getBlockedIntervalsForDay(fixedCommitments = []) {
  const blocked = [];
  for (const fc of Array.isArray(fixedCommitments) ? fixedCommitments : []) {
    const start = parseTimeToMinutes(fc?.start || '09:00');
    const end = parseTimeToMinutes(fc?.end || '15:00');
    if (end > start) blocked.push([start, end]);
  }
  return blocked;
}

function findNextAvailableSlot(dateStr, durationMin, existingTasksForDay = [], { preferredStartMin = 17 * 60, breakMin = 10, fixedCommitments = [] } = {}) {
  const blocked = [
    ...getBlockedIntervalsForDay(fixedCommitments),
    ...existingTasksForDay
      .filter((t) => !t.skipped)
      .map((t) => {
        const s = parseTimeToMinutes(t.startTime || '17:00');
        const e = s + (Number(t.minutes) || 45) + breakMin;
        return [s, e];
      }),
  ].sort((a, b) => a[0] - b[0]);

  let cursor = Math.max(6 * 60, Math.min(22 * 60, preferredStartMin));
  for (const [bStart, bEnd] of blocked) {
    if (cursor + durationMin <= bStart) break;
    if (cursor < bEnd) cursor = bEnd;
  }
  if (cursor + durationMin > 23 * 60 + 30) {
    // Try morning slot 06:30 if evening is full
    let morning = 6 * 60 + 30;
    for (const [bStart, bEnd] of blocked) {
      if (morning + durationMin <= bStart) break;
      if (morning < bEnd) morning = bEnd;
    }
    if (morning + durationMin <= 23 * 60 + 30) cursor = morning;
  }
  return {
    startTime: minutesToTimeStr(cursor),
    endTime: minutesToTimeStr(cursor + durationMin),
  };
}

export function detectScheduleConflicts(tasks = [], fixedCommitments = []) {
  const conflicts = [];
  const byDate = new Map();
  for (const t of tasks) {
    if (t.skipped) continue;
    if (!byDate.has(t.date)) byDate.set(t.date, []);
    byDate.get(t.date).push(t);
  }
  const blocked = getBlockedIntervalsForDay(fixedCommitments);
  for (const [date, list] of byDate.entries()) {
    const sorted = [...list].sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const aStart = parseTimeToMinutes(a.startTime || '17:00');
      const aEnd = aStart + (Number(a.minutes) || 30);
      for (const [bStart, bEnd] of blocked) {
        if (aStart < bEnd && aEnd > bStart) {
          conflicts.push({ date, taskId: a.id, reason: `Overlaps fixed commitment (${minutesToTimeStr(bStart)}–${minutesToTimeStr(bEnd)})` });
        }
      }
      if (i + 1 < sorted.length) {
        const b = sorted[i + 1];
        const bStart = parseTimeToMinutes(b.startTime || '17:00');
        if (aEnd > bStart) {
          conflicts.push({ date, taskId: a.id, otherTaskId: b.id, reason: `Overlaps "${b.title}" on ${date}` });
        }
      }
    }
  }
  return conflicts;
}

/**
 * Deterministic scheduler: allocates non-overlapping study tasks across active days
 * respecting dailyHours, restDays, fixedCommitments, and shared existing active plans.
 */
export function schedulePlanTasksDeterministically({
  curriculumItems = [],
  examDate = '',
  dailyHours = 2,
  restDays = [],
  fixedCommitments = [],
  preferredStartTime = '17:00',
  breakMinutes = 10,
  existingActiveTasks = [],
  dueFlashcardsCount = 0,
  startDateStr = '',
}) {
  const safeDailyMin = Math.min(720, Math.max(30, Math.round((Number(dailyHours) || 2) * 60)));
  const startMs = startDateStr ? new Date(`${startDateStr}T12:00:00Z`).getTime() : Date.now();
  const examMs = examDate ? new Date(`${examDate}T23:59:59Z`).getTime() : startMs + 7 * 86400000;
  const rawDays = Math.max(1, Math.min(45, Math.ceil((examMs - startMs) / 86400000)));
  const restSet = new Set((Array.isArray(restDays) ? restDays : []).map((d) => String(d).slice(0, 3)));
  const preferredStartMin = parseTimeToMinutes(preferredStartTime || '17:00');

  const existingByDate = new Map();
  for (const et of existingActiveTasks) {
    if (!et?.date || et.skipped) continue;
    if (!existingByDate.has(et.date)) existingByDate.set(et.date, []);
    existingByDate.get(et.date).push(et);
  }

  const activeDates = [];
  for (let i = 0; i < rawDays; i++) {
    const dt = new Date(startMs + i * 86400000);
    const dayName = DAY_NAMES[dt.getDay()];
    if (restSet.has(dayName) && rawDays > 2) continue;
    activeDates.push(dt.toISOString().slice(0, 10));
  }
  if (activeDates.length === 0) {
    activeDates.push(new Date(startMs).toISOString().slice(0, 10));
  }

  const totalRequiredMin = curriculumItems.reduce((sum, it) => sum + (Number(it.minutes) || 45), 0);
  const totalAvailableMin = activeDates.length * safeDailyMin;
  const feasible = totalRequiredMin <= totalAvailableMin * 1.1;

  const tasks = [];
  const usedKeys = new Set();
  let itemIdx = 0;

  for (let dIdx = 0; dIdx < activeDates.length; dIdx++) {
    const dateStr = activeDates[dIdx];
    const dayExisting = [...(existingByDate.get(dateStr) || [])];
    const usedToday = dayExisting.reduce((s, t) => s + (Number(t.minutes) || 0), 0);
    let remainingToday = Math.max(0, safeDailyMin - usedToday);

    // Reserve at least 30 min if shared plans already filled the day only partially
    if (remainingToday < 20) continue;

    while (itemIdx < curriculumItems.length && remainingToday >= 20) {
      const item = curriculumItems[itemIdx];
      const dur = Math.min(remainingToday, Math.max(20, Math.min(120, Number(item.minutes) || 45)));
      const dedupeKey = `${dateStr}:${String(item.title || '').toLowerCase()}`;
      if (usedKeys.has(dedupeKey)) {
        itemIdx++;
        continue;
      }
      usedKeys.add(dedupeKey);

      const slot = findNextAvailableSlot(dateStr, dur, [...dayExisting, ...tasks.filter((t) => t.date === dateStr)], {
        preferredStartMin,
        breakMin: Number(breakMinutes) || 10,
        fixedCommitments,
      });

      const resType = item.resourceType || inferModuleResourceType(item.title, item.type);
      const taskObj = {
        id: `tsk_${Date.now()}_${dIdx}_${tasks.length}_${Math.random().toString(36).slice(2, 5)}`,
        date: dateStr,
        startTime: slot.startTime,
        endTime: slot.endTime,
        subject: item.subject || 'General',
        color: item.color || pickSubjectColor(item.subject, itemIdx),
        topic: item.topic || item.title,
        title: item.title,
        type: item.type || 'study',
        resourceType: resType,
        resourceRef: item.resourceRef || '',
        minutes: dur,
        priority: item.priority || 'High',
        difficulty: item.difficulty || 'Medium',
        learningObjective: item.learningObjective || '',
        subtasks: Array.isArray(item.subtasks) ? item.subtasks : [],
        locked: false,
        skipped: false,
        completed: false,
        progress: 0,
        notes: '',
      };
      tasks.push(taskObj);
      remainingToday -= dur;
      itemIdx++;
    }

    // Add FSRS flashcard review session on every 2nd day if due cards exist and budget allows
    if (dueFlashcardsCount > 0 && dIdx % 2 === 1 && remainingToday >= 20) {
      const revMin = Math.min(25, remainingToday);
      const slot = findNextAvailableSlot(dateStr, revMin, [...dayExisting, ...tasks.filter((t) => t.date === dateStr)], {
        preferredStartMin,
        breakMin: Number(breakMinutes) || 10,
        fixedCommitments,
      });
      tasks.push({
        id: `tsk_${Date.now()}_fsrs_${dIdx}_${Math.random().toString(36).slice(2, 5)}`,
        date: dateStr,
        startTime: slot.startTime,
        endTime: slot.endTime,
        subject: 'Spaced Repetition',
        color: '#10B981',
        topic: 'FSRS Due Cards',
        title: `Flashcard Review (${Math.min(20, dueFlashcardsCount)} due cards)`,
        type: 'flashcards',
        resourceType: 'flashcards',
        resourceRef: '',
        minutes: revMin,
        priority: 'Medium',
        difficulty: 'Adaptive',
        learningObjective: 'Reinforce due FSRS flashcards before memory decay.',
        subtasks: [],
        locked: false,
        skipped: false,
        completed: false,
        progress: 0,
        notes: '',
      });
    }
  }

  const unscheduledCount = Math.max(0, curriculumItems.length - itemIdx);
  const insufficientTimeWarning = !feasible || unscheduledCount > 0
    ? `Estimated ${Math.round(totalRequiredMin / 60)}h needed across ${curriculumItems.length} sessions, but only ${Math.round(totalAvailableMin / 60)}h is available before ${examDate || 'your target date'}. ${unscheduledCount} session(s) could not fit.`
    : '';

  const alternatives = insufficientTimeWarning
    ? [
        `Increase daily study availability to ${Math.min(10, Math.ceil(totalRequiredMin / (activeDates.length * 60)))}h/day`,
        'Switch to Exam Mode to prioritize high-weightage & weak topics only',
        'Extend your target exam/completion date by 3–5 days',
      ]
    : [];

  return {
    tasks,
    feasible: !insufficientTimeWarning,
    insufficientTimeWarning,
    alternatives,
    totalRequiredMinutes: totalRequiredMin,
    totalAvailableMinutes: totalAvailableMin,
    conflicts: detectScheduleConflicts(tasks, fixedCommitments),
  };
}

export async function generateAiStudyPlanPreview(uid, opts = {}) {
  const {
    title = 'Semester Exam Prep Plan',
    goalType = 'semester_exam',
    subjects = [],
    examDate = '',
    dailyHours = 2,
    targetTopics = [],
    weakSubjects = [],
    proficiency = 'Intermediate',
    language = 'English',
    preferredStartTime = '17:00',
    breakMinutes = 10,
    restDays = [],
    fixedCommitments = [],
    documentId = '',
    noteId = '',
    syllabusText = '',
    priority = 'High',
  } = opts;

  const [tracker, existingPlans, selectedNote, docChunks] = await Promise.all([
    getLearningTrackerSummary(uid).catch(() => ({ weakTopics: [], remainingLessons: [], metrics: {} })),
    studyRepository.listUserDocs('studyPlans', uid).catch(() => []),
    noteId ? studyRepository.getDocById('studyNotes', noteId).catch(() => null) : Promise.resolve(null),
    documentId ? queryStudyChunks({ uid, documentId, queryText: 'syllabus chapters topics objectives', topK: 6 }).catch(() => []) : Promise.resolve([]),
  ]);

  const weakTopics = (tracker.weakTopics || []).map((w) => w.topic);
  const remainingLessons = (tracker.remainingLessons || []).map((l) => l.title);
  const dueCards = tracker.metrics?.dueReviewCards || 0;
  const subjectList = Array.isArray(subjects) && subjects.length ? subjects : ['Data Structures', 'Operating Systems'];

  const groundedSyllabus = [
    syllabusText ? `Syllabus / OCR Input:\n${String(syllabusText).slice(0, 2200)}` : '',
    selectedNote?.content ? `Smart Note (${selectedNote.title}):\n${String(selectedNote.content).slice(0, 1500)}` : '',
    docChunks.length ? `Uploaded Document Excerpts:\n${docChunks.map((c) => c.excerpt).join('\n').slice(0, 1500)}` : '',
  ].filter(Boolean).join('\n\n');

  let aiCurriculum = [];
  let aiRecommendations = [];
  let milestones = [];
  try {
    const sysPrompt = [
      'You are SkillVerse AI Study Planner Architect.',
      'Return ONLY valid JSON: {"milestones":[{"title":"...","targetOffsetDays":3}],"recommendations":["..."],"items":[{"subject":"...","topic":"...","title":"...","type":"notes|videos|quiz|flashcards|coding|aptitude|interview","minutes":45,"priority":"High|Medium|Low","difficulty":"Easy|Medium|Hard","learningObjective":"...","subtasks":["..."]}]}.',
      'Order prerequisites before advanced topics. Mix learning, practice, and spaced-repetition revision. Keep item titles concise and actionable.',
    ].join(' ');
    const userPrompt = [
      `Plan Title: ${title} | Goal: ${goalType} | Proficiency: ${proficiency} | Language: ${language}`,
      `Subjects: ${subjectList.join(', ')}`,
      targetTopics.length ? `Target Topics: ${targetTopics.join(', ')}` : '',
      weakSubjects.length || weakTopics.length ? `Weak Areas (prioritize): ${[...weakSubjects, ...weakTopics].join(', ')}` : '',
      remainingLessons.length ? `Unfinished Video Lessons: ${remainingLessons.slice(0, 4).join(', ')}` : '',
      `Exam Date: ${examDate || '7 days'} | Daily Budget: ${dailyHours}h`,
      groundedSyllabus || '',
    ].filter(Boolean).join('\n');

    const raw = await callGeminiStudy(sysPrompt, userPrompt, 2400);
    const match = String(raw || '').match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        aiCurriculum = parsed.items.slice(0, 36);
      }
      if (Array.isArray(parsed?.recommendations)) aiRecommendations = parsed.recommendations.map(String).slice(0, 4);
      if (Array.isArray(parsed?.milestones)) milestones = parsed.milestones.slice(0, 5);
    }
  } catch { }

  if (aiCurriculum.length === 0) {
    const topicsPool = Array.from(new Set([...(Array.isArray(targetTopics) ? targetTopics : []), ...weakTopics, ...subjectList].filter(Boolean)));
    topicsPool.forEach((tp, idx) => {
      const subj = subjectList[idx % subjectList.length] || tp;
      aiCurriculum.push(
        {
          subject: subj,
          topic: tp,
          title: `Study & Notes: ${tp}`,
          type: 'notes',
          minutes: 50,
          priority,
          difficulty: 'Medium',
          learningObjective: `Master core concepts and definitions of ${tp}`,
          subtasks: [`Read core concepts of ${tp}`, `Summarize key formulas/rules`],
        },
        {
          subject: subj,
          topic: tp,
          title: `Practice Quiz: ${tp}`,
          type: /dsa|array|tree|graph|binary|stack/i.test(tp) ? 'coding' : 'quiz',
          minutes: 35,
          priority: weakTopics.includes(tp) ? 'High' : 'Medium',
          difficulty: 'Medium',
          learningObjective: `Test accuracy and solve problems on ${tp}`,
          subtasks: [`Solve 5–10 practice questions`, `Review mistakes`],
        }
      );
    });
    aiRecommendations = [
      weakTopics.length ? `Prioritize weak topics first: ${weakTopics.slice(0, 3).join(', ')}` : `Start with foundational ${subjectList[0]} concepts before timed quizzes.`,
      dueCards > 0 ? `Clear ${dueCards} due FSRS flashcards across alternate days.` : 'Generate flashcards after each completed chapter for active recall.',
    ];
    milestones = [
      { title: 'Core Syllabus Coverage', targetOffsetDays: 3 },
      { title: 'Timed Practice & Revision', targetOffsetDays: 6 },
    ];
  }

  const existingActiveTasks = existingPlans
    .filter((p) => (p.status || 'active') === 'active')
    .flatMap((p) => p.tasks || []);

  const scheduled = schedulePlanTasksDeterministically({
    curriculumItems: aiCurriculum,
    examDate,
    dailyHours,
    restDays,
    fixedCommitments,
    preferredStartTime,
    breakMinutes,
    existingActiveTasks,
    dueFlashcardsCount: dueCards,
  });

  return {
    title: String(title || 'Study Plan').trim(),
    goalType,
    subjects: subjectList,
    examDate: examDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    dailyHours: Number(dailyHours) || 2,
    proficiency,
    language,
    preferredStartTime,
    breakMinutes: Number(breakMinutes) || 10,
    restDays: Array.isArray(restDays) ? restDays : [],
    fixedCommitments: Array.isArray(fixedCommitments) ? fixedCommitments : [],
    weakSubjects: Array.isArray(weakSubjects) ? weakSubjects : [],
    priority,
    status: 'active',
    documentId,
    noteId,
    milestones,
    aiRecommendations,
    feasible: scheduled.feasible,
    insufficientTimeWarning: scheduled.insufficientTimeWarning,
    alternatives: scheduled.alternatives,
    conflicts: scheduled.conflicts,
    tasks: scheduled.tasks,
  };
}

export async function saveStudyPlan(uid, planDraft = {}) {
  const id = String(planDraft.id || `pln_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const plan = await studyRepository.saveDoc('studyPlans', id, {
    ...planDraft,
    id,
    userId: uid,
    status: planDraft.status || 'active',
    tasks: Array.isArray(planDraft.tasks) ? planDraft.tasks : [],
    updatedAt: new Date().toISOString(),
    createdAt: planDraft.createdAt || new Date().toISOString(),
  });

  await logStudyActivity(uid, {
    type: 'study_plan_created',
    planId: id,
    title: `Created Study Plan: ${plan.title}`,
  }).catch(() => {});

  return plan;
}

/**
 * Automatically reschedules missed (date < today && !completed && !skipped) or incomplete tasks
 * while preserving completed and locked tasks. Stores undo snapshot.
 */
export function computeIntelligentReschedule(plan = {}, { mode = 'balanced', todayStr = new Date().toISOString().slice(0, 10) } = {}) {
  const allTasks = Array.isArray(plan.tasks) ? plan.tasks : [];
  const preserved = [];
  const toReschedule = [];

  for (const t of allTasks) {
    if (t.completed || t.locked || t.skipped) {
      preserved.push(t);
    } else if (t.date < todayStr || mode === 'exam_mode' || mode === 'recovery') {
      toReschedule.push(t);
    } else {
      preserved.push(t);
    }
  }

  if (toReschedule.length === 0) {
    return { changedCount: 0, beforeTasks: allTasks, afterTasks: allTasks, summary: 'No missed or pending tasks needed rescheduling.' };
  }

  // Sort high priority / weak topics first in exam_mode
  toReschedule.sort((a, b) => {
    const pOrder = { High: 0, Medium: 1, Low: 2 };
    return (pOrder[a.priority] ?? 1) - (pOrder[b.priority] ?? 1);
  });

  const dailyLimitMin = Math.min(720, Math.max(45, Math.round((Number(plan.dailyHours) || 2) * (mode === 'exam_mode' ? 75 : mode === 'recovery' ? 45 : 60))));
  const restSet = new Set((plan.restDays || []).map((d) => String(d).slice(0, 3)));
  const preferredStartMin = parseTimeToMinutes(plan.preferredStartTime || '17:00');
  const breakMin = Number(plan.breakMinutes) || 10;
  const fixedCommitments = plan.fixedCommitments || [];

  const afterTasks = [...preserved];
  let dayOffset = 0;
  let movedIdx = 0;

  while (movedIdx < toReschedule.length && dayOffset < 30) {
    const dt = new Date(new Date(`${todayStr}T12:00:00Z`).getTime() + dayOffset * 86400000);
    const dateStr = dt.toISOString().slice(0, 10);
    const dayName = DAY_NAMES[dt.getUTCDay()];
    dayOffset++;
    if (restSet.has(dayName) && mode !== 'exam_mode') continue;

    const dayTasks = afterTasks.filter((t) => t.date === dateStr && !t.skipped);
    const usedMin = dayTasks.reduce((s, t) => s + (Number(t.minutes) || 0), 0);
    let rem = Math.max(0, dailyLimitMin - usedMin);

    while (movedIdx < toReschedule.length && rem >= 20) {
      const orig = toReschedule[movedIdx];
      const dur = Math.min(rem, Number(orig.minutes) || 45);
      const slot = findNextAvailableSlot(dateStr, dur, afterTasks.filter((t) => t.date === dateStr), {
        preferredStartMin,
        breakMin,
        fixedCommitments,
      });
      afterTasks.push({
        ...orig,
        date: dateStr,
        startTime: slot.startTime,
        endTime: slot.endTime,
        minutes: dur,
        rescheduledFrom: orig.date,
      });
      rem -= dur;
      movedIdx++;
    }
  }

  afterTasks.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  return {
    changedCount: toReschedule.length,
    beforeTasks: allTasks,
    afterTasks,
    summary: `Redistributed ${toReschedule.length} task(s) across upcoming available slots (${mode.replace('_', ' ')}).`,
  };
}

export async function getStudyPlannerStats(uid) {
  const [plans, focusSessions, activity, tracker] = await Promise.all([
    studyRepository.listUserDocs('studyPlans', uid).catch(() => []),
    studyRepository.listUserDocs('studyFocusSessions', uid).catch(() => []),
    studyRepository.listUserDocs('studyActivity', uid).catch(() => []),
    getLearningTrackerSummary(uid).catch(() => ({ weakTopics: [], metrics: {} })),
  ]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayFocusMin = Math.round(
    focusSessions
      .filter((s) => String(s.startedAt || s.createdAt || '').slice(0, 10) === todayStr)
      .reduce((acc, s) => acc + (Number(s.durationSec) || 0), 0) / 60
  );

  // Build 12-week (84 days) GitHub-style activity heatmap
  const countsByDate = new Map();
  for (const s of focusSessions) {
    const d = String(s.startedAt || s.createdAt || '').slice(0, 10);
    if (d) countsByDate.set(d, (countsByDate.get(d) || 0) + Math.max(1, Math.round((Number(s.durationSec) || 0) / 900)));
  }
  for (const a of activity) {
    const d = String(a.createdAt || '').slice(0, 10);
    if (d) countsByDate.set(d, (countsByDate.get(d) || 0) + 1);
  }
  for (const p of plans) {
    for (const t of p.tasks || []) {
      if (t.completed && t.date) countsByDate.set(t.date, (countsByDate.get(t.date) || 0) + 1);
    }
  }

  const heatmap = [];
  for (let i = 83; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    heatmap.push({ date: d, count: countsByDate.get(d) || 0 });
  }

  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    if ((countsByDate.get(d) || 0) > 0) streak++;
    else if (i > 0) break;
  }

  return {
    todayFocusMinutes: todayFocusMin,
    streakDays: streak,
    heatmap,
    weakTopics: (tracker.weakTopics || []).slice(0, 5),
    dueReviewCards: tracker.metrics?.dueReviewCards || 0,
    recentFocusSessions: focusSessions.slice(0, 15),
  };
}

export async function askStudyPlannerMentor(uid, { question = '', planId = '' } = {}) {
  const [plans, stats] = await Promise.all([
    studyRepository.listUserDocs('studyPlans', uid).catch(() => []),
    getStudyPlannerStats(uid),
  ]);
  const activePlan = plans.find((p) => p.id === planId) || plans[0] || null;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayTasks = (activePlan?.tasks || []).filter((t) => t.date === todayStr);
  const missedCount = (activePlan?.tasks || []).filter((t) => !t.completed && !t.skipped && t.date < todayStr).length;

  const sys = 'You are SkillVerse AI Study Mentor. Give concise, actionable, realistic study advice in 3-5 bullet points based strictly on the student plan and stats.';
  const prompt = [
    `Student Question: ${question || 'Give me a daily summary and priority recommendation.'}`,
    `Active Plan: ${activePlan ? `${activePlan.title} (Exam: ${activePlan.examDate}, ${activePlan.dailyHours}h/day)` : 'None yet'}`,
    `Today's Tasks (${todayTasks.length}): ${todayTasks.map((t) => `${t.startTime} ${t.title} (${t.completed ? 'done' : 'pending'})`).join('; ') || 'None'}`,
    `Missed Tasks: ${missedCount} | Streak: ${stats.streakDays}d | Today Focus: ${stats.todayFocusMinutes}m`,
    `Weak Topics: ${(stats.weakTopics || []).map((w) => w.topic).join(', ') || 'None'}`,
  ].join('\n');

  const reply = await callGeminiStudy(sys, prompt, 700);
  return {
    reply: reply || `Focus on your ${todayTasks.length || 0} scheduled tasks today (${missedCount} missed tasks ready to reschedule).`,
    missedCount,
    todayTasksCount: todayTasks.length,
  };
}

/**
 * Extracts syllabus topics/chapters from an uploaded image (base64) using Gemini multimodal OCR.
 */
export async function extractSyllabusOcrFromImage({ base64Data = '', mimeType = 'image/png' } = {}) {
  const cleanB64 = String(base64Data || '').replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanB64) {
    throw Object.assign(new Error('Syllabus image data is required'), { statusCode: 400 });
  }
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (!geminiKey) {
    throw Object.assign(new Error('Gemini API key not configured for image OCR'), { statusCode: 503 });
  }
  const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: 'Extract all academic subjects, units, chapters, and topics from this syllabus image as a clean, concise list. Return plain text only.',
                },
                { inlineData: { mimeType: mimeType || 'image/png', data: cleanB64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 1200 },
        }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim();
      if (text) return { text, provider: model };
    } catch { }
  }
  throw Object.assign(new Error('Unable to extract text from syllabus image right now'), { statusCode: 503 });
}

/**
 * Updates matching pending planner tasks ONLY when genuine learning activity completes
 * (e.g. quiz submitted, FSRS review completed, or video lesson completed).
 */
export async function syncPlannerActivityProgress(uid, { topic = '', resourceType = '', completed = false, progressPct = 0 } = {}) {
  const normTopic = String(topic || '').toLowerCase().trim();
  if (!normTopic && !resourceType) return { updatedPlans: 0, updatedTasks: 0 };

  const plans = await studyRepository.listUserDocs('studyPlans', uid).catch(() => []);
  let updatedPlans = 0;
  let updatedTasks = 0;

  for (const plan of plans) {
    if ((plan.status || 'active') !== 'active') continue;
    let changed = false;
    const nextTasks = (plan.tasks || []).map((t) => {
      if (t.completed || t.skipped) return t;
      const tTitle = String(t.title || '').toLowerCase();
      const tTopic = String(t.topic || '').toLowerCase();
      const topicMatch = normTopic && (tTitle.includes(normTopic) || tTopic.includes(normTopic) || normTopic.includes(tTopic));
      const typeMatch = resourceType && t.resourceType === resourceType;
      if ((normTopic && topicMatch && (!resourceType || typeMatch)) || (!normTopic && typeMatch)) {
        changed = true;
        updatedTasks++;
        const nextProgress = completed ? 100 : Math.max(Number(t.progress) || 0, Number(progressPct) || 50);
        return {
          ...t,
          progress: nextProgress,
          ...(completed ? { completed: true } : {}),
        };
      }
      return t;
    });
    if (changed) {
      updatedPlans++;
      await studyRepository.saveDoc('studyPlans', plan.id, {
        ...plan,
        tasks: nextTasks,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
  }
  return { updatedPlans, updatedTasks };
}
