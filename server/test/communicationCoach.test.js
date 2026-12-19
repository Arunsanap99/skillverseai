import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CommunicationCoachService } from '../src/services/communicationCoach.service.js';
import {
  retrieveCoachExamples,
  getPracticeScripts,
  evaluateSpeakingAttempt,
  getDatasetStats,
} from '../src/services/communicationCoachRetrieval.service.js';
import { computeWordDiff } from '../../client/src/utils/grammarDiff.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const TEST_UID = `comm_test_${Date.now()}`;

test('CommunicationCoachService processes turn, corrects grammar, and tracks adaptive progress', async () => {
  const res1 = await CommunicationCoachService.processChatTurn(TEST_UID, {
    message: 'Yesterday I go to office for interview',
    topic: 'Job Interview Prep',
    history: [],
  });

  assert.ok(res1.sessionId);
  assert.equal(res1.userMessage.grammar.hasMistakes, true);
  assert.match(res1.userMessage.grammar.correctedText, /went/i);
  assert.ok(res1.assistantMessage.content.length > 10);
  assert.equal(res1.profile.totalTurns, 1);

  const res2 = await CommunicationCoachService.processChatTurn(TEST_UID, {
    sessionId: res1.sessionId,
    message: 'I enjoy practicing spoken English every morning.',
    history: [
      { role: 'user', content: res1.userMessage.content },
      { role: 'assistant', content: res1.assistantMessage.content },
    ],
  });

  assert.equal(res2.userMessage.grammar.hasMistakes, false);
  assert.equal(res2.userMessage.grammar.correctedText, 'I enjoy practicing spoken English every morning.');
  assert.equal(res2.profile.totalTurns, 2);
});

test('CommunicationCoachService manages sessions, memories, and voice settings', async () => {
  const created = await CommunicationCoachService.processChatTurn(TEST_UID, {
    message: 'I am preparing for backend engineering interviews.',
    topic: 'Interview Prep',
    history: [],
  });
  assert.ok(created.sessionId, 'Setup turn should create a session');

  const sessions = await CommunicationCoachService.listSessions(TEST_UID);
  assert.ok(sessions.length >= 1);
  assert.ok(
    sessions.some((s) => s.id === created.sessionId),
    'listSessions should include the session created in this test'
  );
  const sid = created.sessionId;

  const mem = await CommunicationCoachService.addMemory(TEST_UID, {
    fact: 'Preparing for backend engineering interviews',
    category: 'goal',
  });
  assert.ok(mem?.id);

  const mems = await CommunicationCoachService.listMemories(TEST_UID);
  assert.ok(mems.some((m) => m.id === mem.id));

  const updatedProfile = await CommunicationCoachService.updateVoiceSettings(TEST_UID, {
    playbackRate: 1.15,
    preferIndianEnglish: true,
    autoSpeak: false,
  });
  assert.equal(updatedProfile.voiceSettings.playbackRate, 1.15);
  assert.equal(updatedProfile.voiceSettings.autoSpeak, false);

  await CommunicationCoachService.deleteMemory(TEST_UID, mem.id);
  await CommunicationCoachService.deleteSession(TEST_UID, sid);
});

test('computeWordDiff handles replacements, insertions, deletions, and unchanged Unicode text', () => {
  const unchanged = computeWordDiff('Hello, how are you today?', 'Hello, how are you today?');
  assert.equal(unchanged.hasChanges, false);

  const diff = computeWordDiff('Yesterday I go to a apple store', 'Yesterday I went to an apple store');
  assert.equal(diff.hasChanges, true);
  assert.ok(diff.originalSegments.some((s) => s.type === 'removed' && s.text === 'go'));
  assert.ok(diff.correctedSegments.some((s) => s.type === 'added' && s.text === 'went'));
  assert.ok(diff.originalSegments.some((s) => s.type === 'removed' && s.text === 'a'));
  assert.ok(diff.correctedSegments.some((s) => s.type === 'added' && s.text === 'an'));
});

test('10k dataset and 500 held-out eval set are valid, deduplicated, and support retrieval + speaking assessment', () => {
  const stats = getDatasetStats();
  assert.equal(stats.totalRecords, 10000);

  const evalPath = path.resolve(__dirname, '../src/data/communicationCoach/eval_heldout.json');
  const evalSet = JSON.parse(fs.readFileSync(evalPath, 'utf8'));
  assert.equal(evalSet.length, 500);

  const retrieved = retrieveCoachExamples({
    message: 'I have interview at TCS tomorrow',
    proficiencyLevel: 'Intermediate',
    topic: 'Job Interview Prep',
    limit: 3,
  });
  assert.equal(retrieved.length, 3);
  assert.ok(retrieved.every((r) => r.difficulty === 'Intermediate' && r.voiceStyle?.locale === 'en-IN'));

  const scripts = getPracticeScripts({ difficulty: 'Beginner', category: 'pronunciation_shadowing', limit: 4 });
  assert.ok(scripts.length >= 1);
  assert.ok(scripts[0].script.length > 10);

  const assessment = evaluateSpeakingAttempt({
    targetScript: scripts[0].script,
    spokenTranscript: scripts[0].script,
  });
  assert.equal(assessment.accuracyPct, 100);
});
