import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearInterviewMemoryCache,
  listUserInterviewHistory,
  saveInterviewReportToHistory,
} from '../src/services/aiInterview.service.js';
import {
  createInterviewSession,
  finalizeInterview,
  getSessionById,
  getUserHistory,
  handleInterviewTurn,
} from '../src/controllers/interview.controller.js';
import { isFirebaseInitialized } from '../src/config/firebase.js';

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const userA = { uid: `persist_user_a_${uniqueSuffix}`, name: 'Alice Candidate', email: 'alice@example.test' };
const userB = { uid: `persist_user_b_${uniqueSuffix}`, name: 'Bob Candidate', email: 'bob@example.test' };

test('interview persistence survives restart, deduplicates, paginates, and isolates two users', async () => {
  // 1. Create interview session for User A
  const createRes = createMockRes();
  await createInterviewSession(
    {
      user: userA,
      body: {
        role: 'Software Engineer',
        difficulty: 'medium',
        interviewType: 'technical',
        durationMinutes: 15,
        personaId: 'ananya-deshmukh',
      },
    },
    createRes
  );
  assert.equal(createRes.statusCode, 201);
  const interviewIdA1 = createRes.body.data.interviewId;
  assert.ok(interviewIdA1);

  const firstQuestion =
    typeof createRes.body.data.questions[0] === 'string'
      ? createRes.body.data.questions[0]
      : createRes.body.data.questions[0]?.question || 'Explain HTTP idempotency.';

  // 2. Submit answer & receive follow-up / response
  const turnRes = createMockRes();
  await handleInterviewTurn(
    {
      user: userA,
      body: {
        interviewId: interviewIdA1,
        questionIndex: 0,
        question: firstQuestion,
        candidateAnswer: 'PUT and DELETE are idempotent because repeating them leaves server state unchanged.',
        conversationHistory: [],
        role: 'Software Engineer',
        language: 'en',
        personaId: 'ananya-deshmukh',
        remainingSeconds: 600,
      },
    },
    turnRes
  );
  assert.equal(turnRes.statusCode, 200);
  assert.equal(turnRes.body.success, true);

  // 3. Finalize & evaluate (call twice to verify idempotency / duplicate safety)
  const evalPayload = {
    interviewId: interviewIdA1,
    config: { role: 'Software Engineer', difficulty: 'medium', interviewType: 'technical' },
    transcripts: [
      { role: 'interviewer', text: firstQuestion },
      { role: 'candidate', text: 'PUT and DELETE are idempotent.' },
    ],
    codeSubmissions: [],
    durationSeconds: 180,
  };

  const evalRes1 = createMockRes();
  await finalizeInterview({ user: userA, body: evalPayload }, evalRes1);
  assert.equal(evalRes1.statusCode, 200);
  assert.equal(evalRes1.body.success, true);
  if (isFirebaseInitialized) {
    assert.equal(evalRes1.body.persisted, true, 'Finalized interview must persist to Firestore without error');
  }

  const evalRes2 = createMockRes();
  await finalizeInterview({ user: userA, body: evalPayload }, evalRes2);
  assert.equal(evalRes2.statusCode, 200);
  assert.equal(evalRes2.body.success, true);

  // Save a second completed interview for User A with newer timestamp to test pagination
  const interviewIdA2 = `int_page_${uniqueSuffix}`;
  await saveInterviewReportToHistory(userA.uid, {
    interviewId: interviewIdA2,
    completedAt: new Date(Date.now() + 5000).toISOString(),
    config: { role: 'Backend Engineer' },
    summary: 'Second interview for pagination check.',
  });

  // Save one completed interview for User B
  const interviewIdB1 = `int_b_${uniqueSuffix}`;
  await saveInterviewReportToHistory(userB.uid, {
    interviewId: interviewIdB1,
    completedAt: new Date(Date.now() + 1000).toISOString(),
    config: { role: 'Frontend Engineer' },
    summary: 'User B private report.',
  });

  // 4. Simulate server restart by clearing in-memory session cache
  if (isFirebaseInitialized) {
    clearInterviewMemoryCache();
  }

  // Reload User A session by ID (must restore from Firestore if initialized)
  const sessionResA = createMockRes();
  await getSessionById({ user: userA, params: { id: interviewIdA1 }, query: {} }, sessionResA);
  assert.equal(sessionResA.statusCode, 200);
  assert.equal(sessionResA.body.data.status, 'completed');

  // Reload User A history with pagination (limit=1)
  const page1Res = createMockRes();
  await getUserHistory({ user: userA, query: { limit: '1' } }, page1Res);
  assert.equal(page1Res.statusCode, 200);
  assert.equal(page1Res.body.data.length, 1);
  assert.equal(page1Res.body.data[0].interviewId, interviewIdA2);
  assert.equal(page1Res.body.pagination.hasMore, true);
  assert.ok(page1Res.body.pagination.nextCursor);

  const page2Res = createMockRes();
  await getUserHistory({ user: userA, query: { limit: '1', cursor: page1Res.body.pagination.nextCursor } }, page2Res);
  assert.equal(page2Res.statusCode, 200);
  assert.equal(page2Res.body.data.length, 1);
  assert.equal(page2Res.body.data[0].interviewId, interviewIdA1);
  assert.equal(page2Res.body.pagination.hasMore, false);

  // Deduplication check: total count for User A must be exactly 2
  const allA = await listUserInterviewHistory(userA.uid, { limit: 10 });
  assert.equal(allA.items.length, 2);

  // 5. Two-user isolation checks
  const crossSessionRes = createMockRes();
  await getSessionById({ user: userB, params: { id: interviewIdA1 }, query: {} }, crossSessionRes);
  assert.equal(crossSessionRes.statusCode, 404);

  const crossHistRes = createMockRes();
  await getUserHistory({ user: userB, query: { studentId: userA.uid } }, crossHistRes);
  assert.equal(crossHistRes.statusCode, 403);

  const ownHistB = createMockRes();
  await getUserHistory({ user: userB, query: {} }, ownHistB);
  assert.equal(ownHistB.statusCode, 200);
  assert.equal(ownHistB.body.data.length, 1);
  assert.equal(ownHistB.body.data[0].interviewId, interviewIdB1);

  if (isFirebaseInitialized) {
    assert.ok(allA.source.startsWith('firestore'), `Expected Firestore source after restart, got ${allA.source}`);
  }
});
