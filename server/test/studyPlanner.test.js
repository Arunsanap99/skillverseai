import test from 'node:test';
import assert from 'node:assert/strict';
import {
  schedulePlanTasksDeterministically,
  computeIntelligentReschedule,
  detectScheduleConflicts,
  inferModuleResourceType,
  syncPlannerActivityProgress,
} from '../src/services/studyPlanner.service.js';

test('Deterministic scheduler respects fixed commitments, rest days, and detects insufficient time', () => {
  const items = Array.from({ length: 8 }, (_, i) => ({
    subject: 'DSA',
    topic: `Topic ${i + 1}`,
    title: `Study DSA Topic ${i + 1}`,
    type: 'coding',
    minutes: 60,
    priority: 'High',
  }));

  const res = schedulePlanTasksDeterministically({
    curriculumItems: items,
    examDate: '2026-12-18',
    startDateStr: '2026-12-16',
    dailyHours: 2,
    restDays: [],
    fixedCommitments: [{ label: 'College', start: '09:00', end: '17:00' }],
    preferredStartTime: '17:00',
    breakMinutes: 10,
  });

  assert.equal(res.conflicts.length, 0);
  assert.equal(res.feasible, false);
  assert.ok(res.insufficientTimeWarning.length > 10);
  assert.ok(res.alternatives.length >= 2);
  for (const t of res.tasks) {
    assert.ok(t.startTime >= '17:00' || t.startTime < '09:00');
  }
});

test('computeIntelligentReschedule preserves completed and locked tasks while moving missed tasks', () => {
  const plan = {
    dailyHours: 2,
    restDays: [],
    preferredStartTime: '17:00',
    breakMinutes: 10,
    fixedCommitments: [],
    tasks: [
      { id: 't1', date: '2026-12-10', startTime: '17:00', minutes: 45, title: 'Completed Task', completed: true, locked: false, priority: 'High' },
      { id: 't2', date: '2026-12-12', startTime: '18:00', minutes: 45, title: 'Locked Task', completed: false, locked: true, priority: 'Medium' },
      { id: 't3', date: '2026-12-11', startTime: '17:00', minutes: 45, title: 'Missed Task', completed: false, locked: false, priority: 'High' },
    ],
  };

  const out = computeIntelligentReschedule(plan, { mode: 'exam_mode', todayStr: '2026-12-16' });
  assert.equal(out.changedCount, 1);
  const t1After = out.afterTasks.find((t) => t.id === 't1');
  const t2After = out.afterTasks.find((t) => t.id === 't2');
  const t3After = out.afterTasks.find((t) => t.id === 't3');
  assert.equal(t1After.date, '2026-12-10');
  assert.equal(t2After.date, '2026-12-12');
  assert.ok(t3After.date >= '2026-12-16');
});

test('detectScheduleConflicts flags overlapping tasks and fixed commitments', () => {
  const conflicts = detectScheduleConflicts(
    [
      { id: 'a', date: '2026-12-16', startTime: '10:00', minutes: 60, title: 'Task A' },
      { id: 'b', date: '2026-12-16', startTime: '10:30', minutes: 45, title: 'Task B' },
    ],
    [{ label: 'College', start: '09:00', end: '15:00' }]
  );
  assert.ok(conflicts.length >= 2);
});

test('inferModuleResourceType maps tasks to accurate SkillVerse modules', () => {
  assert.equal(inferModuleResourceType('Practice Binary Search in Java'), 'coding');
  assert.equal(inferModuleResourceType('FSRS Flashcard Review'), 'flashcards');
  assert.equal(inferModuleResourceType('Watch Normalization Video Lecture'), 'videos');
  assert.equal(inferModuleResourceType('TCS NQT Quantitative Aptitude'), 'aptitude');
});

test('syncPlannerActivityProgress handles empty or unmatched activity safely', async () => {
  const res = await syncPlannerActivityProgress('nonexistent-planner-uid', { topic: '', resourceType: '' });
  assert.deepEqual(res, { updatedPlans: 0, updatedTasks: 0 });
});
