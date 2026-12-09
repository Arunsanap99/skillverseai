import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSkillioIntent } from '../../client/src/config/skillioActionRegistry.js';

test('Skillio resolves read-only status from real routing state', () => {
  const res = resolveSkillioIntent('where am I?', '/app/learning/dsa-platform');
  assert.equal(res.kind, 'read_status');
  assert.equal(res.requiresConfirmation, false);
  assert.ok(res.message.includes('/app/learning/dsa-platform'));
});

test('Skillio resolves "open DSA Practice" and "open my resume" navigation actions', () => {
  const dsa = resolveSkillioIntent('Hey Skillo, open DSA Practice', '/app/dashboard');
  assert.equal(dsa.kind, 'navigate');
  assert.equal(dsa.requiresConfirmation, true);
  assert.equal(dsa.route, '/app/learning/dsa-platform');
  assert.equal(dsa.actions[0].type, 'navigate');

  const hinglish = resolveSkillioIntent('Skillo, DSA section kholo', '/app/dashboard');
  assert.equal(hinglish.kind, 'navigate');
  assert.equal(hinglish.route, '/app/learning/dsa-platform');

  const resume = resolveSkillioIntent('open my resume', '/app/dashboard');
  assert.equal(resume.kind, 'navigate');
  assert.equal(resume.route, '/app/career/resume-builder');
});

test('Skillio resolves "find binary search questions" as read-only search without confirmation', () => {
  const res = resolveSkillioIntent('find binary search questions', '/app/dashboard');
  assert.equal(res.kind, 'read_search');
  assert.equal(res.requiresConfirmation, false);
  assert.equal(res.query, 'binary search');
  assert.equal(res.route, '/app/learning/dsa-platform?q=binary%20search');
});

test('Skillio enforces explicit confirmation on state-changing write commands', () => {
  const res = resolveSkillioIntent('apply to this job', '/app/career/job-matching');
  assert.equal(res.kind, 'write_action');
  assert.equal(res.requiresConfirmation, true);
});

test('Skillio resolves "select first medium question" and "explain this question"', () => {
  const sel = resolveSkillioIntent('select first medium question', '/app/learning/dsa-platform');
  assert.equal(sel.kind, 'select');
  assert.equal(sel.actions[0].type, 'select');

  const exp = resolveSkillioIntent('explain this question', '/app/learning/dsa-platform');
  assert.equal(exp.kind, 'read_explain');
  assert.equal(exp.requiresConfirmation, false);
});
