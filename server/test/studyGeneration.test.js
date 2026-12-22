import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import { studyRepository } from '../src/services/studyStudio.service.js';
import { generateGroundedQuiz } from '../src/services/studyStudioPhase2.service.js';
import { generateSmartFlashcards } from '../src/services/flashcardsFsrs.service.js';

const note = { userId: 'qa', title: 'Collections', content: 'A stack removes the most recently added item first. A queue removes the oldest item first. A tree organizes nodes in a hierarchy. A graph connects vertices with edges.' };
test('Study generation with unavailable providers', async t => {
  const { GEMINI_API_KEY, GROQ_API_KEY } = env;
  t.after(() => Object.assign(env, { GEMINI_API_KEY, GROQ_API_KEY }));
  env.GEMINI_API_KEY = env.GROQ_API_KEY = '';
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  t.mock.method(studyRepository, 'getDocById', async () => note);
  t.mock.method(studyRepository, 'saveDoc', async (_, id, data) => ({ ...data, id }));
  for (const opts of [{ noteId: 'n1' }, { topic: 'Binary Search' }]) {
    await t.test('Quiz ' + JSON.stringify(opts), async () => {
      const quiz = await generateGroundedQuiz('qa', opts);
      assert.ok(quiz.questions.length);
      for (const q of quiz.questions) {
        assert.equal(new Set(q.options).size, 4);
        assert.ok(q.options[q.correctIndex]);
        if (opts.noteId) assert.ok(note.content.includes(q.options[q.correctIndex]));
      }
    });
    await t.test('Deck ' + JSON.stringify(opts), async () => {
      const deck = await generateSmartFlashcards('qa', opts);
      assert.ok(deck.cards.length);
      if (opts.noteId) assert.ok(note.content.includes(deck.cards[0].back));
    });
  }
});
