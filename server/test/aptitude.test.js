import test from 'node:test';
import assert from 'node:assert/strict';
import { aptitudeService } from '../src/services/aptitude.service.js';

test('Aptitude: Verify Categories (Quant 30, Logical 50, Verbal 25)', async () => {
  const categories = await aptitudeService.getCategories();
  assert.equal(categories.length, 3, 'Must have exactly 3 primary categories');

  const quant = categories.find((c) => c.id === 'quant');
  const logical = categories.find((c) => c.id === 'logical');
  const verbal = categories.find((c) => c.id === 'verbal');

  assert.ok(quant, 'Quantitative Aptitude category must exist');
  assert.equal(quant.topicCount, 30, 'Quantitative must have 30 topics');
  assert.equal(quant.testCount, 90, 'Quantitative must have 90 tests (3 per topic)');
  assert.equal(quant.questionCount, 1350, 'Quantitative must have 1350 questions');

  assert.ok(logical, 'Logical Reasoning category must exist');
  assert.equal(logical.topicCount, 50, 'Logical Reasoning must have 50 topics');
  assert.equal(logical.testCount, 150, 'Logical Reasoning must have 150 tests (3 per topic)');
  assert.equal(logical.questionCount, 2250, 'Logical Reasoning must have 2250 questions');

  assert.ok(verbal, 'Verbal Ability category must exist');
  assert.equal(verbal.topicCount, 25, 'Verbal Ability must have 25 topics');
  assert.equal(verbal.testCount, 75, 'Verbal Ability must have 75 tests (3 per topic)');
  assert.equal(verbal.questionCount, 1125, 'Verbal Ability must have 1125 questions');
});

test('Aptitude: Verify Topic & Test Hierarchy (105 Topics, 315 Tests, 15 Qs each, 30 mins)', async () => {
  const quantTopics = await aptitudeService.getTopics('quant');
  assert.equal(quantTopics.length, 30, 'Quant must return 30 topics');

  const logicalTopics = await aptitudeService.getTopics('logical');
  assert.equal(logicalTopics.length, 50, 'Logical must return 50 topics');

  const verbalTopics = await aptitudeService.getTopics('verbal');
  assert.equal(verbalTopics.length, 25, 'Verbal must return 25 topics');

  // Verify first topic details
  const sampleTopic = await aptitudeService.getTopicById(quantTopics[0].id);
  assert.ok(sampleTopic, 'Topic must be found');
  assert.equal(sampleTopic.tests.length, 3, 'Topic must have Easy, Medium, Hard tests');

  const testIds = sampleTopic.tests.map((t) => t.id);
  assert.ok(testIds.some((id) => id.includes('easy')), 'Easy test must exist');
  assert.ok(testIds.some((id) => id.includes('medium')), 'Medium test must exist');
  assert.ok(testIds.some((id) => id.includes('hard')), 'Hard test must exist');

  sampleTopic.tests.forEach((t) => {
    assert.equal(t.questionCount, 15, 'Each test must have 15 fixed questions');
    assert.equal(t.durationMinutes, 30, 'Each test must have 30-minute timer');
  });
});

test('Aptitude: Client-Safe Question Payload (Anti-Cheat Protection)', async () => {
  const quantTopics = await aptitudeService.getTopics('quant');
  const sampleTopic = await aptitudeService.getTopicById(quantTopics[0].id);
  const testId = sampleTopic.tests[0].id;

  const testPayload = await aptitudeService.getTestById(testId);
  assert.ok(testPayload, 'Test payload must exist');
  assert.equal(testPayload.questions.length, 15, 'Must return exactly 15 questions');

  // Anti-cheat verification: Ensure no answers or explanations leaked to client!
  for (const q of testPayload.questions) {
    assert.ok(q.question, 'Question text must be present');
    assert.ok(q.options?.A, 'Option A must be present');
    assert.ok(q.options?.B, 'Option B must be present');
    assert.ok(q.options?.C, 'Option C must be present');
    assert.ok(q.options?.D, 'Option D must be present');

    assert.equal(q.correctOption, undefined, 'CRITICAL: correctOption must NOT be in client question payload');
    assert.equal(q.correctAnswer, undefined, 'CRITICAL: correctAnswer must NOT be in client question payload');
    assert.equal(q.explanation, undefined, 'CRITICAL: explanation must NOT be in client question payload');
  }
});

test('Aptitude: Secure Server-Side Scoring & Results Review', async () => {
  const quantTopics = await aptitudeService.getTopics('quant');
  const sampleTopic = await aptitudeService.getTopicById(quantTopics[0].id);
  const testId = sampleTopic.tests[0].id;
  const testPayload = await aptitudeService.getTestById(testId);

  // Submit test with partial answers
  const q1 = testPayload.questions[0].id;
  const q2 = testPayload.questions[1].id;
  const userAnswers = {
    [q1]: 'B',
    [q2]: 'C',
  };

  const result = await aptitudeService.submitTest(testId, {
    userAnswers,
    timeSpentSeconds: 340,
    userId: 'student_test_123',
  });

  assert.ok(result, 'Result must be returned');
  assert.equal(result.totalQuestions, 15, 'Total questions must be 15');
  assert.equal(typeof result.score, 'number', 'Score must be a number');
  assert.equal(typeof result.percentage, 'number', 'Percentage must be a number');
  assert.equal(typeof result.passed, 'boolean', 'Passed must be a boolean');
  assert.equal(result.timeSpentSeconds, 340);

  // Explanations must be available in result review ONLY after submission
  assert.equal(result.questionResults.length, 15);
  for (const r of result.questionResults) {
    assert.ok(r.correctChoice, 'Review must contain correctChoice');
    assert.ok(r.explanation, 'Review must contain step-by-step explanation');
    assert.equal(typeof r.isCorrect, 'boolean');
  }
});

test('Aptitude: Unlimited Retakes & Attempt History Tracking', async () => {
  const quantTopics = await aptitudeService.getTopics('quant');
  const sampleTopic = await aptitudeService.getTopicById(quantTopics[0].id);
  const testId = sampleTopic.tests[0].id;

  const userId = 'student_retake_user';

  // First attempt
  await aptitudeService.submitTest(testId, {
    userAnswers: {},
    timeSpentSeconds: 100,
    userId,
  });

  // Second attempt (retake)
  await aptitudeService.submitTest(testId, {
    userAnswers: { [sampleTopic.tests[0].id]: 'A' },
    timeSpentSeconds: 150,
    userId,
  });

  const history = await aptitudeService.getUserAttempts(userId, testId);
  assert.ok(history, 'Attempt history must exist');
  assert.equal(history.totalAttempts, 2, 'Must record 2 attempts for retake user');
  assert.ok(history.latestAttempt, 'Latest attempt must be present');
});

test('Aptitude: Most Repeated Questions (20 Tests, 15 Questions each, 0 Negative Marking)', async () => {
  const repeatedTests = await aptitudeService.getMostRepeatedTests();
  assert.equal(repeatedTests.length, 20, 'Must have exactly 20 numbered tests for Most Repeated Questions');

  for (let i = 0; i < 20; i++) {
    const t = repeatedTests[i];
    const expectedNum = i + 1;
    const expectedStr = String(expectedNum).padStart(2, '0');
    assert.equal(t.id, `repeated-test-${expectedStr}`, `Test ID must match repeated-test-${expectedStr}`);
    assert.equal(t.title, `Test ${expectedStr}`, `Title must be Test ${expectedStr}`);
    assert.equal(t.totalQuestions, 15, 'Must have exactly 15 questions per test');
    assert.equal(t.totalMarks, 15, 'Must have exactly 15 total marks');
    assert.equal(t.durationMinutes, 30, 'Must have 30 minute duration');
    assert.equal(t.questionIds.length, 15, 'Must contain exactly 15 question IDs');
  }

  // Load Test 01 and verify client-safe questions
  const test01 = await aptitudeService.getTestById('repeated-test-01');
  assert.ok(test01, 'Test 01 must exist');
  assert.equal(test01.questions.length, 15, 'Must return 15 client questions');

  for (const q of test01.questions) {
    assert.ok(q.id, 'Question must have id');
    assert.ok(q.question, 'Question must have text');
    assert.ok(q.options, 'Question must have options');
    assert.ok(q.options.A && q.options.B && q.options.C && q.options.D, 'Options must have A, B, C, D');
    assert.equal(q.correctOption, undefined, 'Correct option must NOT be leaked');
    assert.equal(q.correctAnswer, undefined, 'Correct answer text must NOT be leaked');
    assert.equal(q.explanation, undefined, 'Explanation must NOT be leaked');
  }

  // Submit test and verify scoring
  const submission = await aptitudeService.submitTest('repeated-test-01', {
    userAnswers: {},
    timeSpentSeconds: 45,
    userId: 'student_test_user',
  });

  assert.equal(submission.totalQuestions, 15, 'Total questions must be 15');
  assert.equal(submission.score, 0, 'Score must be 0 for all unattempted');
  assert.equal(submission.unansweredCount, 15, 'Unanswered count must be 15');
  assert.equal(submission.unattemptedCount, 15, 'Unattempted count must be 15');
  assert.equal(submission.questionResults.length, 15, 'Must have 15 results');

  for (const r of submission.questionResults) {
    assert.ok(r.correctChoice, 'Must reveal correctChoice');
    assert.ok(r.explanation, 'Must reveal detailed explanation for unattempted questions');
    assert.equal(r.isSkipped, true, 'isSkipped must be true');
  }
});
