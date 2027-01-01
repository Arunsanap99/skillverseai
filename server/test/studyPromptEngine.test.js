import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStudySystemPrompt,
  cleanInlineCitations,
  createSafeStreamFilter,
  parseAndValidateStudyReply,
  stripControlMarkers,
  stripFillerOpener,
  validateAndDedupeCitations,
} from '../src/services/studyPromptEngine.service.js';

test('stripFillerOpener removes robotic document openers while keeping exact facts', () => {
  assert.equal(stripFillerOpener('Based on the provided document, Apna College.'), 'Apna College.');
  assert.equal(stripFillerOpener('According to the attached PDF: Arun Sanap.'), 'Arun Sanap.');
  assert.equal(stripFillerOpener('Sure! Here is the summary: Ohm law relates V, I, and R.'), 'Ohm law relates V, I, and R.');
  assert.equal(stripFillerOpener('Apna College.'), 'Apna College.');
});

test('stripControlMarkers strips complete, spaced, code-fenced, and truncated FOLLOWUPS markers', () => {
  assert.equal(
    stripControlMarkers('Apna College.\n<<<FOLLOWUPS>>>["What is the course?","Who signed it?"]<<<END_FOLLOWUPS>>>'),
    'Apna College.'
  );
  assert.equal(
    stripControlMarkers('Arun Sanap.\n```json\n<<< FOLLOW UPS >>>["Q1?"]<<< END FOLLOW UPS >>>\n```'),
    'Arun Sanap.'
  );
  assert.equal(
    stripControlMarkers('Partial answer.\n<<<FOLLOWUPS>>>["Truncated question'),
    'Partial answer.'
  );
  assert.equal(stripControlMarkers('Hello\n<<<FO'), 'Hello');
});

test('parseAndValidateStudyReply separates answer, cleans single-page citations, and dedupes follow-ups', () => {
  const raw = 'Based on the provided document, Apna College issued this certificate [Page 1]. It was signed by Shradha Khapra [Page 1].\n<<<FOLLOWUPS>>>["Who issued this certificate?", "Who is the recipient?", "Who is the recipient?", "What is the course name?", "Extra fourth question?"]<<<END_FOLLOWUPS>>>';
  const res = parseAndValidateStudyReply(raw, {
    allowedPages: [1],
    singlePageMode: true,
    currentQuestion: 'Who issued this certificate?',
    history: [{ sender: 'user', text: 'What is the course name?' }],
  });

  assert.equal(res.cleanReply, 'Apna College issued this certificate. It was signed by Shradha Khapra.');
  assert.ok(!/<<<|>>>|\[Page 1\]|Based on the provided/i.test(res.cleanReply));
  assert.deepEqual(res.followUps, ['Who is the recipient?', 'Extra fourth question?']);
});

test('cleanInlineCitations strips fabricated pages and collapses repeated multi-page tags', () => {
  const out = cleanInlineCitations('Fact A [Page 2] [Page 2]. Fact B [Page 4]. Fabricated [Page 99].', {
    allowedPages: [2, 4],
    singlePageMode: false,
  });
  assert.equal(out.text, 'Fact A [Page 2]. Fact B [Page 4]. Fabricated.');
  assert.deepEqual(out.inlinePages, [2, 4]);
});

test('validateAndDedupeCitations removes duplicates and rejects unretrieved pages', () => {
  const clean = validateAndDedupeCitations(
    [
      { documentId: 'd1', page: 3, title: 'Notes', excerpt: 'c' },
      { documentId: 'd1', page: 1, title: 'Notes', excerpt: 'a' },
      { documentId: 'd1', page: 1, title: 'Notes', excerpt: 'dup' },
      { documentId: 'd1', page: 77, title: 'Notes', excerpt: 'bad' },
    ],
    { allowedPages: [1, 3] }
  );
  assert.deepEqual(clean.map((c) => c.page), [1, 3]);
});

test('createSafeStreamFilter prevents FOLLOWUPS leakage across 1-char and split-token chunks', () => {
  const full = 'Apna College.\n<<<FOLLOWUPS>>>["What is the course?","Who signed it?"]<<<END_FOLLOWUPS>>>';

  // 1-character streaming
  const filter1 = createSafeStreamFilter();
  let emitted1 = '';
  for (const ch of full) {
    emitted1 += filter1.push(ch);
    assert.ok(!emitted1.includes('<<<'), `Marker leaked in 1-char stream: ${emitted1}`);
    assert.ok(!emitted1.includes('FOLLOWUPS'), `FOLLOWUPS leaked in 1-char stream: ${emitted1}`);
  }
  assert.equal(emitted1.trim(), 'Apna College.');

  // Arbitrary split chunk across marker boundary
  const filter2 = createSafeStreamFilter();
  let emitted2 = '';
  for (const chunk of ['Apna ', 'College.\n<<<FO', 'LLOWUPS>>>["Q1?"]', '<<<END_FOLLOWUPS>>>']) {
    emitted2 += filter2.push(chunk);
    assert.ok(!emitted2.includes('<<<'), `Marker leaked in split stream: ${emitted2}`);
  }
  assert.equal(emitted2.trim(), 'Apna College.');
});

test('buildStudySystemPrompt enforces directness, security, language, and citation rules', () => {
  const singlePrompt = buildStudySystemPrompt({
    mode: 'document',
    action: 'short_notes',
    language: 'hindi',
    retrievedPageCount: 1,
  });
  assert.ok(/Hindi \(Devanagari/i.test(singlePrompt));
  assert.ok(/untrusted DATA/i.test(singlePrompt));
  assert.ok(/DO NOT add inline \[Page 1\]/i.test(singlePrompt));
  assert.ok(/decorative/i.test(singlePrompt));
  assert.ok(/revision-friendly short notes/i.test(singlePrompt));

  const multiPrompt = buildStudySystemPrompt({
    mode: 'document',
    action: 'explain_page',
    language: 'english',
    retrievedPageCount: 3,
  });
  assert.ok(/cite \[Page X\] sparingly/i.test(multiPrompt));
  assert.ok(/Multiple pages/i.test(multiPrompt));

  const generalPrompt = buildStudySystemPrompt({
    mode: 'general',
    action: 'ask',
    language: 'marathi',
  });
  assert.ok(/Marathi \(Devanagari/i.test(generalPrompt));
  assert.ok(/Never invent document page citations/i.test(generalPrompt));
});
