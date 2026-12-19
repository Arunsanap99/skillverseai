import test from 'node:test';
import assert from 'node:assert/strict';

import { verifyResearchSources } from '../src/services/smartNotesResearch.service.js';
import {
  classifyAcademicTopic,
  planTextbookChapters,
  scoreAcademicNotesQuality,
  validateAcademicMarkdown,
} from '../src/services/smartNotesEngine.service.js';

test('verifyResearchSources reports unavailable honestly when no sources or doc context exist', () => {
  const res = verifyResearchSources([], '');
  assert.equal(res.status, 'unavailable');
  assert.equal(res.verifiedCount, 0);
  assert.equal(res.webVerifiedCount, 0);
  assert.equal(res.hasUserDoc, false);
  assert.match(res.summary, /unavailable/i);
});

test('verifyResearchSources filters invalid URLs/short extracts and deduplicates', () => {
  const res = verifyResearchSources([
    { provider: 'Wikipedia', title: 'Binary Search', url: 'https://en.wikipedia.org/wiki/Binary_search', extract: 'Binary search is an efficient algorithm for finding an item from a sorted list of items.' },
    { provider: 'Wikipedia', title: 'Binary Search Dup', url: 'https://en.wikipedia.org/wiki/Binary_search', extract: 'Duplicate URL should be ignored cleanly.' },
    { provider: 'Bad', title: 'Invalid', url: 'ftp://bad.local/x', extract: 'Should be rejected because protocol is not http/https.' },
    { provider: 'Short', title: 'Too Short', url: 'https://example.com/short', extract: 'Too short' },
  ], '');

  assert.equal(res.status, 'partial');
  assert.equal(res.webVerifiedCount, 1);
  assert.equal(res.verifiedSources.length, 1);

  const verifiedRes = verifyResearchSources([
    { provider: 'Wikipedia', title: 'Binary Search', url: 'https://en.wikipedia.org/wiki/Binary_search', extract: 'Binary search is an efficient algorithm for finding an item from a sorted list of items.' },
    { provider: 'OpenAlex', title: 'Binary Search Study', url: 'https://doi.org/10.1000/test', extract: 'An empirical analysis of binary search performance in sorted arrays and cache behavior.' },
  ], '');
  assert.equal(verifiedRes.status, 'verified');
  assert.equal(verifiedRes.webVerifiedCount, 2);
});

test('scoreAcademicNotesQuality flags filler, false verification claims, and sparse content', () => {
  const emptyScore = scoreAcademicNotesQuality('');
  assert.equal(emptyScore.overall, 0);
  assert.equal(emptyScore.needsRevision, true);

  const dishonestDraft = [
    '# Binary Search',
    '## Overview',
    'As an AI, it is important to note that this was verified via external web sources.',
    'Value is undefined here.',
  ].join('\n\n');
  const badScore = scoreAcademicNotesQuality(dishonestDraft, {
    topic: 'Binary Search',
    format: 'Detailed Academic Notes',
    researchStatus: 'unavailable',
  });
  assert.equal(badScore.needsRevision, true);
  assert.ok(badScore.overall < 75);
  assert.ok(badScore.weakReasons.some((r) => /filler/i.test(r)));
  assert.ok(badScore.weakReasons.some((r) => /web verification/i.test(r)));
  assert.ok(badScore.weakReasons.some((r) => /placeholder/i.test(r)));
});

test('scoreAcademicNotesQuality rewards well-structured student-friendly notes', () => {
  const goodNotes = [
    '# Binary Search Algorithm',
    '## 1. Introduction & Core Idea',
    'Binary search finds a target value inside a **sorted** array by repeatedly cutting the search space in half. Instead of checking every element one by one, it compares the middle element with the target.',
    '- Works only on sorted collections such as arrays.',
    '- Compares the middle element `mid` with the target.',
    '- Discards the half that cannot contain the target.',
    '- Runs in $O(\\log n)$ time in the worst case.',
    '## 2. Step-by-Step Working & Diagram',
    '```mermaid\nflowchart TD\nA[Start: low=0, high=n-1] --> B{low <= high?}\nB -->|Yes| C[Check mid]\nB -->|No| D[Return -1]\n```',
    '## 3. Java Implementation & Example',
    '```java\nint binarySearch(int[] arr, int target) {\n  int low = 0, high = arr.length - 1;\n  while (low <= high) {\n    int mid = low + (high - low) / 2;\n    if (arr[mid] == target) return mid;\n    if (arr[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\n```',
    '- Real-world example: Looking up a word in a physical dictionary.',
    '- Common mistake: Using `(low + high) / 2` can cause integer overflow.',
    '## 4. Exam Questions & Quick Revision',
    '- **2-Mark Q:** What is the precondition for binary search? *Answer: The input array must be sorted.*',
    '- **Quick takeaway:** Halving the search range each step gives logarithmic time complexity.',
    ...Array.from({ length: 18 }, (_, i) => `Point ${i + 1}: Binary search halves the remaining search interval on every comparison step.`),
  ].join('\n\n');

  const score = scoreAcademicNotesQuality(goodNotes, {
    topic: 'Binary Search',
    format: 'Detailed Academic Notes',
    researchStatus: 'verified',
  });
  assert.ok(score.overall >= 80, `Expected >= 80, got ${score.overall} (${score.weakReasons.join('; ')})`);
  assert.equal(score.needsRevision, false);
});

test('validateAcademicMarkdown catches ungrounded page citations and unclosed fences', () => {
  const ungrounded = '# Topic\n\n## Section\n\nAccording to [Page 9], this happens.';
  const res = validateAcademicMarkdown(ungrounded, [1, 2]);
  assert.equal(res.valid, false);
  assert.ok(res.issues.some((i) => /unverified page citations/i.test(i)));

  const unclosedFence = '# Topic\n\n## Code\n\n```java\nint x = 1;';
  const res2 = validateAcademicMarkdown(unclosedFence, []);
  assert.equal(res2.valid, false);
  assert.ok(res2.issues.length > 0);
});

test('planTextbookChapters adapts depth for Short Notes vs Detailed Academic Notes across subjects', () => {
  const bioDomain = classifyAcademicTopic('Photosynthesis', 'Detailed Academic Notes');
  const bioDetailed = planTextbookChapters({ topic: 'Photosynthesis', format: 'Detailed Academic Notes', domainInfo: bioDomain });
  const bioShort = planTextbookChapters({ topic: 'Photosynthesis', format: 'Short Notes', domainInfo: bioDomain });

  assert.ok(bioDetailed.chapters.length > bioShort.chapters.length);
  assert.ok(bioDetailed.pageBudget.target > bioShort.pageBudget.target);
});
