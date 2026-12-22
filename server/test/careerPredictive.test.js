import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCareerDigitalTwin,
  computePredictiveIntelligence,
  parseDailyStudyHours,
} from '../../client/src/utils/careerPredictiveEngine.js';

test('parseDailyStudyHours parses preference ranges and falls back safely', () => {
  assert.equal(parseDailyStudyHours('2-4 hours/day'), 3);
  assert.equal(parseDailyStudyHours('1-2 hours/day'), 1.5);
  assert.equal(parseDailyStudyHours('unknown'), 2);
  assert.equal(parseDailyStudyHours(5), 5);
});

test('computeCareerDigitalTwin handles missing student records without fake defaults', () => {
  const twin = computeCareerDigitalTwin({});
  assert.equal(twin.targetRole, 'Not set');
  assert.equal(twin.verifiedSkillCount, 0);
  assert.equal(twin.dsaSolved, 0);
  assert.equal(twin.aptitudeAverage, null);
  assert.equal(twin.hasResumeEvidence, false);
  assert.equal(twin.assessmentCompleted, false);
});

test('computePredictiveIntelligence calculates time-to-readiness, stagnation alert, and next actions', () => {
  const now = new Date('2026-12-21T12:00:00.000Z');
  const twin = computeCareerDigitalTwin({
    studentProfile: { skills: [{ name: 'JS', verified: true }], projects: [] },
    careerPreferences: { targetRoles: ['Full-Stack Developer'] },
    isAssessmentCompleted: false,
    stats: { solved: 10, tests: 1, average: 70, streak: 0 },
    tasks: [],
    milestones: [],
    dailyHours: '2-4 hours/day',
  });

  const pred = computePredictiveIntelligence({
    totalReadiness: 40,
    targetReadiness: 80,
    skillGap: { missing: ['System Design', 'Docker'], needsImprovement: ['SQL'] },
    digitalTwin: twin,
    tasks: [],
    now,
  });

  assert.equal(pred.gapPoints, 40);
  assert.ok(pred.estimatedWeeks > 0);
  assert.equal(pred.isStagnating, true);
  assert.ok(pred.stagnationReason);
  assert.equal(pred.skillForecast.length, 3);
  assert.ok(pred.nextActions.some((a) => a.id === 'assessment'));
  assert.ok(pred.nextActions.some((a) => a.id === 'top-gap'));
});

test('computePredictiveIntelligence clears stagnation when recent task is completed', () => {
  const now = new Date('2026-12-21T12:00:00.000Z');
  const recentTask = { id: 't1', completed: true, completedAt: '2026-12-20T09:00:00.000Z' };
  const pred = computePredictiveIntelligence({
    totalReadiness: 82,
    targetReadiness: 80,
    skillGap: {},
    digitalTwin: { dailyStudyHours: 3, streakDays: 0, assessmentCompleted: true, dsaSolved: 50, projectCount: 3, hasResumeEvidence: true },
    tasks: [recentTask],
    now,
  });

  assert.equal(pred.estimatedWeeks, 0);
  assert.equal(pred.isStagnating, false);
  assert.equal(pred.recentCompletedTasks, 1);
  assert.equal(pred.nextActions.length, 0);
});

import {
  SCENARIO_PRESETS,
  compareCareerScenarios,
  buildWeeklyMentorProposal,
  upsertDailySnapshot,
  computeReadinessTrends,
} from '../../client/src/utils/careerPredictiveEngine.js';

test('compareCareerScenarios calculates overlap, missing skills, and readiness delta', () => {
  const preset = SCENARIO_PRESETS.find((p) => p.id === 'fullstack-vs-ai');
  const result = compareCareerScenarios({
    optionA: preset.optionA,
    optionB: preset.optionB,
    studentSkills: ['JavaScript', 'React', 'Node.js', 'Git'],
    dailyStudyHours: 3,
  });

  assert.ok(result.optionA.overlapPct > result.optionB.overlapPct);
  assert.ok(result.readinessDelta > 0);
  assert.ok(result.optionB.missing.includes('PyTorch'));
  assert.ok(result.uncertaintyNote.includes('estimates'));
});

test('buildWeeklyMentorProposal requires explicit confirmation and supports Hinglish', () => {
  const proposal = buildWeeklyMentorProposal({
    digitalTwin: { targetRole: 'Full Stack Developer', dsaSolved: 12, projectCount: 1 },
    predictive: { skillForecast: [{ skill: 'Docker' }] },
    language: 'hinglish',
  });

  assert.equal(proposal.requiresConfirmation, true);
  assert.ok(proposal.headline.includes('Preview'));
  assert.ok(proposal.tasks.length >= 3);
  assert.ok(proposal.tasks.some((t) => t.title.includes('Docker')));
});

test('upsertDailySnapshot deduplicates same-day entries and computeReadinessTrends calculates deltas', () => {
  let list = [];
  list = upsertDailySnapshot(list, { date: '2026-12-01', readiness: 40, verifiedSkills: 2, dsaSolved: 5 });
  list = upsertDailySnapshot(list, { date: '2026-12-14', readiness: 55, verifiedSkills: 4, dsaSolved: 15 });
  list = upsertDailySnapshot(list, { date: '2026-12-21', readiness: 62, verifiedSkills: 5, dsaSolved: 22 });
  // Duplicate same-day update should overwrite instead of append
  list = upsertDailySnapshot(list, { date: '2026-12-21', readiness: 65, verifiedSkills: 6, dsaSolved: 24 });

  assert.equal(list.length, 3);
  assert.equal(list[2].readiness, 65);

  const trends = computeReadinessTrends(list);
  assert.equal(trends.count, 3);
  assert.equal(trends.delta7d, 10);
  assert.equal(trends.delta30d, 25);
  assert.equal(trends.skillDelta, 4);
  assert.ok(trends.consistencyPct > 0);
});

import { dedupeProposedTasks } from '../../client/src/utils/careerPredictiveEngine.js';

test('dedupeProposedTasks blocks duplicate mentor tasks across existing planner and repeated confirmation', () => {
  const existing = [{ title: 'Solve 5 targeted DSA problems (Arrays/Trees/DP)' }];
  const proposed = [
    { id: '1', title: 'solve 5 targeted dsa problems (arrays/trees/dp)' },
    { id: '2', title: 'Study & practice: Docker' },
    { id: '3', title: 'Study & practice: Docker' },
  ];
  const unique = dedupeProposedTasks(proposed, existing);
  assert.equal(unique.length, 1);
  assert.equal(unique[0].title, 'Study & practice: Docker');
});
