import test from 'node:test';
import { env } from '../src/config/env.js';
import assert from 'node:assert/strict';
import { createEmptyCard } from 'ts-fsrs';

import {
  assistFlashcardWithAi,
  convertDeckToQuiz,
  previewFsrsIntervals,
  resolveAcademicTopicContext,
  reviewCardWithFsrs,
  undoLastFsrsReview,
} from '../src/services/flashcardsFsrs.service.js';

test('resolveAcademicTopicContext disambiguates String/Array/Tree as programming concepts', () => {
  const strCtx = resolveAcademicTopicContext('String');
  assert.equal(strCtx.wasDisambiguated, true);
  assert.match(strCtx.resolvedTopic, /Java\/DSA|character arrays|indexing/i);
  assert.match(strCtx.inferredDomain, /Computer Science/i);

  const physCtx = resolveAcademicTopicContext('String', { subject: 'Physics Waves' });
  assert.equal(physCtx.wasDisambiguated, false);
});

test('FSRS scheduling computes 4 intervals and supports review + undo round-trip', async () => {
  const now = new Date();
  const card = {
    id: 'fc_unit_1',
    type: 'concept',
    front: 'What is the time complexity of Binary Search?',
    back: 'O(log n)',
    status: 'new',
    repetitions: 0,
    lapses: 0,
    fsrs: { ...createEmptyCard(now), due: now.toISOString(), last_review: null },
  };
  const previews = previewFsrsIntervals(card, 0.9, now);
  assert.ok(previews.again && previews.hard && previews.good && previews.easy);

  const deck = { id: 'deck_unit_1', userId: 'test-fc-uid', retention: 0.9, cards: [card], reviewHistory: [] };
  const reviewed = await reviewCardWithFsrs('test-fc-uid', deck, 'fc_unit_1', 'good', { reviewEventId: 'ev_1' });
  assert.equal(reviewed.cards[0].repetitions, 1);
  const undone = await undoLastFsrsReview('test-fc-uid', reviewed);
  assert.equal(undone.cards[0].repetitions, 0);
});

test('assistFlashcardWithAi supports Explain Simply in Hinglish and Visualize Mermaid', async () => {
  const card = {
    front: 'What is the time complexity of Binary Search?',
    back: '$O(\\log n)$ because the search interval halves at every step.',
  };

  const hinglishRes = await assistFlashcardWithAi('test-fc-uid', {
    card,
    action: 'explain_simply',
    language: 'Hinglish',
  });
  assert.ok(hinglishRes.reply.length > 15);
  assert.equal(/[\u0900-\u097F]/.test(hinglishRes.reply), false, 'Hinglish explanation should remain readable without Devanagari clutter');

  const vizRes = await assistFlashcardWithAi('test-fc-uid', {
    card,
    action: 'visualize',
    language: 'English',
  });
  assert.ok(vizRes.mermaid && vizRes.mermaid.length > 10);
});

test('convertDeckToQuiz converts a flashcard deck into a timed quiz', async () => {
  const mockDeck = {
    id: 'deck_mock_1',
    title: 'Stacks & Queues',
    subject: 'DSA',
    difficulty: 'Medium',
    cards: [
      { front: 'Which principle does a Stack follow?', back: 'LIFO (Last In, First Out)' },
      { front: 'Which principle does a Queue follow?', back: 'FIFO (First In, First Out)' },
      { front: 'What is the time complexity of push() in an array stack?', back: 'O(1) amortized' },
    ],
  };
  const quiz = await convertDeckToQuiz('test-fc-uid', mockDeck);
  assert.ok(quiz?.id);
  assert.ok(Array.isArray(quiz.questions) && quiz.questions.length >= 2);
});

test('Flashcard review works without configured AI providers', async (t) => {
  const keys = { GEMINI_API_KEY: env.GEMINI_API_KEY, GROQ_API_KEY: env.GROQ_API_KEY };
  t.after(() => Object.assign(env, keys));
  env.GEMINI_API_KEY = env.GROQ_API_KEY = '';
  const card = { front: 'What does "x < 3" mean?', back: 'x is less than 3' };
  const result = await assistFlashcardWithAi('test-fc-uid', { card, action: 'visualize' });
  assert.match(result.reply, /unavailable/);
  assert.match(result.mermaid, /^flowchart TD/);
  assert.match(result.mermaid, /#60;/);
  const explanation = await assistFlashcardWithAi('test-fc-uid', { card });
  assert.ok(explanation.reply.includes(card.back));
});
