import test from 'node:test';
import assert from 'node:assert/strict';
import {
  previewFsrsIntervals,
  reviewCardWithFsrs,
  undoLastFsrsReview,
  createCardsFromQuizMistakes,
  computeCardRetentionPct,
} from '../src/services/flashcardsFsrs.service.js';

const mockDeck = {
  id: 'deck_test_fsrs_1',
  userId: 'usr_fsrs_test',
  title: 'DSA Binary Search',
  retention: 0.9,
  cards: [
    {
      id: 'fc_1',
      type: 'concept',
      front: 'What is the time complexity of Binary Search?',
      back: 'O(log n)',
      status: 'new',
      lapses: 0,
      repetitions: 0,
    },
  ],
  reviewHistory: [],
};

test('FSRS: previewFsrsIntervals returns 4 deterministic intervals without AI', () => {
  const prev = previewFsrsIntervals(mockDeck.cards[0], 0.9, new Date('2026-12-16T10:00:00Z'));
  assert.ok(prev.again);
  assert.ok(prev.hard);
  assert.ok(prev.good);
  assert.ok(prev.easy);
  assert.notStrictEqual(prev.again, prev.easy);
});

test('FSRS: Again vs Hard vs Good vs Easy update stability, difficulty, lapses, and deduplicate reviewEventId', async () => {
  const d1 = await reviewCardWithFsrs('usr_fsrs_test', mockDeck, 'fc_1', 'hard', { reviewEventId: 'ev_1' });
  const c1 = d1.cards[0];
  assert.strictEqual(c1.repetitions, 1);
  assert.strictEqual(c1.lapses, 0);
  assert.ok(c1.fsrs.stability > 0);

  // Idempotent duplicate reviewEventId should not increment reps
  const d1Dup = await reviewCardWithFsrs('usr_fsrs_test', d1, 'fc_1', 'hard', { reviewEventId: 'ev_1' });
  assert.strictEqual(d1Dup.cards[0].repetitions, 1);

  // Easy increases stability further
  const d2 = await reviewCardWithFsrs('usr_fsrs_test', d1, 'fc_1', 'easy', { reviewEventId: 'ev_2' });
  assert.ok(d2.cards[0].fsrs.stability > c1.fsrs.stability);

  // Again marks relearning
  const d3 = await reviewCardWithFsrs('usr_fsrs_test', d2, 'fc_1', 'again', { reviewEventId: 'ev_3' });
  assert.strictEqual(d3.cards[0].status, 'relearning');

  // Undo restores previous snapshot
  const undone = await undoLastFsrsReview('usr_fsrs_test', d3);
  assert.strictEqual(undone.cards[0].fsrs.stability, d2.cards[0].fsrs.stability);
  assert.strictEqual(undone.reviewHistory.length, 2);

  // Predicted retention is computable after review
  const ret = computeCardRetentionPct(undone.cards[0]);
  assert.ok(typeof ret === 'number' && ret >= 0 && ret <= 100);
});

test('FSRS: createCardsFromQuizMistakes converts only wrong answers', async () => {
  const deck = await createCardsFromQuizMistakes('usr_fsrs_test', {
    quizTitle: 'OS Scheduling Quiz',
    mistakes: [
      { question: 'Q1', options: ['A', 'B'], correctIndex: 0, isCorrect: true },
      { question: 'Which scheduler causes convoy effect?', options: ['SJF', 'FCFS'], correctIndex: 1, isCorrect: false, explanation: 'FCFS runs long CPU bursts first.' },
    ],
  });
  assert.strictEqual(deck.cards.length, 1);
  assert.strictEqual(deck.cards[0].back, 'FCFS');
  assert.strictEqual(deck.cards[0].bookmarked, true);
});
