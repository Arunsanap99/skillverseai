import test from 'node:test';
import assert from 'node:assert/strict';

import { executeCodeVerified } from '../src/services/codeExecution.service.js';
import {
  analyzeTopicForVideoOutline,
  buildWebVtt,
  classifySubjectDomain,
  validateTeachingPlan,
} from '../src/services/studyWhiteboardEngine.service.js';
import { normalizeNarrationForTts } from '../src/services/narrationPipeline.service.js';

test('Video captions break long narration into readable cues within each scene', () => {
  const narration = 'We start with a sorted list. Compare the middle value with the target. If the target is larger, discard the left half and search the remaining values.';
  const vtt = buildWebVtt([{ startSec: 58, endSec: 70, narration }]);
  const cues = vtt.trim().split('\n\n').slice(1).map(cue => cue.split('\n'));
  assert.ok(cues.length >= 3);
  assert.equal(cues.flatMap(c => c.slice(2)).join(' '), narration);
  assert.match(cues[0][1], /^00:00:58.000 --> /);
  assert.match(cues.at(-1)[1], / --> 00:01:10.000$/);
  cues.forEach((cue, i) => {
    assert.ok(cue.length <= 4 && cue.slice(2).every(line => line.length <= 42));
    if (i) assert.equal(cue[1].split(' --> ')[0], cues[i - 1][1].split(' --> ')[1]);
  });
});

test('executeCodeVerified executes real Python and JavaScript code and never fabricates unavailable runtimes', async () => {
  const pyRes = await executeCodeVerified({
    code: 'arr = [2, 5, 8, 12, 16]\nprint("mid:", arr[2])',
    language: 'Python',
  });
  assert.equal(pyRes.executed, true);
  assert.equal(pyRes.stdout, 'mid: 8');

  const jsRes = await executeCodeVerified({
    code: 'const arr = [10, 20, 30]; console.log(arr.indexOf(20));',
    language: 'JavaScript',
  });
  assert.equal(jsRes.executed, true);
  assert.equal(jsRes.stdout, '1');

  const emptyRes = await executeCodeVerified({ code: '', language: 'Java' });
  assert.equal(emptyRes.executed, false);
});

test('validateTeachingPlan enforces Hinglish purity (English board + conversational Hinglish narration)', () => {
  const validHinglishScenes = [
    {
      sceneType: 'lesson_intro',
      heading: 'Binary Search Overview',
      narration: 'Namaste dosto! Aaj hum Binary Search algorithm ko bilkul basic intuition se samjhenge aur dekhenge ki ek sorted array mein yeh fast search kaise kaam karta hai aur linear search se itna fast kyun hota hai.',
      visualData: { mainText: 'Binary Search', bullets: ['Sorted array', 'Divide and conquer'] },
    },
    {
      sceneType: 'dsa_array',
      heading: 'Binary Search Pointers',
      narration: 'Yahan hum low, mid aur high pointers use karte hain. Jab middle element target se chhota hota hai toh left half poora eliminate ho jaata hai aur hum sirf right half par search continue karte hain.',
      visualData: { array: [2, 5, 8, 12, 16], pointers: [{ label: 'low', index: 0 }, { label: 'mid', index: 2 }, { label: 'high', index: 4 }], eliminatedIndices: [0, 1] },
    },
    {
      sceneType: 'code_walkthrough',
      heading: 'Java Implementation',
      narration: 'Ab Java code dekhte hain jahan while loop tab tak chalta hai jab tak low less than or equal to high rehta hai, aur har step par safe mid formula use karke overflow avoid kiya jaata hai.',
      visualData: { codeLines: ['int low = 0;', 'int high = arr.length - 1;', 'while (low <= high) {', '  int mid = low + (high - low) / 2;', '}'], output: 'Index: 2' },
    },
    {
      sceneType: 'dry_run_trace',
      heading: 'Dry Run Table',
      narration: 'Is dry run table mein dekho har step par low, high aur mid values kaise update hoti hain jab hum sorted array ke andar target value sixteen ko step by step search karte hain.',
      visualData: { headers: ['Step', 'low', 'high', 'mid', 'Action'], rows: [['1', '0', '4', '2', 'Found']] },
    },
  ];

  const ok = validateTeachingPlan({ scenes: validHinglishScenes }, 'dsa_algorithm', false, true, 'subtopic', 'Hinglish');
  assert.equal(ok.valid, true, `Expected valid, got: ${ok.issues.join('; ')}`);

  const badBoard = structuredClone(validHinglishScenes);
  badBoard[0].heading = 'बाइनरी सर्च';
  const resBadBoard = validateTeachingPlan({ scenes: badBoard }, 'dsa_algorithm', false, true, 'subtopic', 'Hinglish');
  assert.equal(resBadBoard.valid, false);
  assert.ok(resBadBoard.issues.some((i) => /zero Devanagari/i.test(i)));

  const badPureHindi = structuredClone(validHinglishScenes);
  badPureHindi[0].narration = 'नमस्ते छात्रों आज हम इस विषय को बुनियादी सिद्धांत से लेकर व्यावहारिक उदाहरण तक चरण दर चरण समझेंगे ब्लैकबोर्ड पर हम मुख्य परिभाषा देखेंगे।';
  const resPureHindi = validateTeachingPlan({ scenes: badPureHindi }, 'dsa_algorithm', false, true, 'subtopic', 'Hinglish');
  assert.equal(resPureHindi.valid, false);
  assert.ok(resPureHindi.issues.some((i) => /100% pure Hindi/i.test(i)));
});

test('analyzeTopicForVideoOutline and classifySubjectDomain adapt across DSA, Math, and DBMS', () => {
  assert.equal(classifySubjectDomain('Binary Search Algorithm'), 'dsa_algorithm');
  assert.equal(classifySubjectDomain('Quadratic Equations & Derivatives'), 'mathematics');
  assert.equal(classifySubjectDomain('DBMS Normalization BCNF'), 'dbms_cs_theory');

  const outline = analyzeTopicForVideoOutline('Binary Search', { level: 'Intermediate', targetDuration: 'auto' });
  assert.equal(outline.domainKey, 'dsa');
  assert.ok(outline.academicOutline.length >= 6);
});

test('normalizeNarrationForTts converts Roman Hinglish for Indian TTS cleanly', () => {
  const res = normalizeNarrationForTts('Toh dosto aaj hum Binary Search samjhenge in O(log n) time.', 'Hinglish');
  assert.equal(res.isHindiMode, true);
  assert.ok(res.text.length > 10);
});
