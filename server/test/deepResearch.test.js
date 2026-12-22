import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertSafePublicUrl,
  checkAndConsumeBudget,
  getProviderHealthReport,
  getUserBudgetStatus,
  parseUploadedAttachment,
  selectProvidersForQuery,
} from '../src/services/deepResearchProviders.service.js';
import {
  appendResearchSources,
  deduplicateAndRankSources,
  detectLanguage,
  detectDocumentIntent,
  exportResearchPdfBuffer,
  registerActiveRun,
  scoreSourceCredibility,
  stopActiveRun,
  validateInlineCitations,
} from '../src/services/deepResearchEngine.service.js';

test('SSRF guard blocks private, localhost, metadata, and non-HTTP URLs', async () => {
  await assert.rejects(() => assertSafePublicUrl('http://localhost:5000/secret', { skipDns: true }));
  await assert.rejects(() => assertSafePublicUrl('http://127.0.0.1/admin', { skipDns: true }));
  await assert.rejects(() => assertSafePublicUrl('http://169.254.169.254/latest/meta-data/', { skipDns: true }));
  await assert.rejects(() => assertSafePublicUrl('http://192.168.1.10/', { skipDns: true }));
  await assert.rejects(() => assertSafePublicUrl('file:///etc/passwd', { skipDns: true }));
  await assert.rejects(() => assertSafePublicUrl('http://user:pass@example.com/', { skipDns: true }));
  const safe = await assertSafePublicUrl('https://arxiv.org/abs/1706.03762', { skipDns: true });
  assert.equal(safe, 'https://arxiv.org/abs/1706.03762');
});

test('Provider selection adapts by mode and query domain without requiring optional keys', () => {
  const quick = selectProvidersForQuery('B+ Tree indexing', 'quick').map((p) => p.id);
  const academic = selectProvidersForQuery('clinical cancer therapy trial', 'academic').map((p) => p.id);
  assert.ok(quick.includes('wikipedia') || quick.includes('openalex'));
  assert.ok(academic.includes('openalex'));
  assert.ok(academic.includes('pubmed'));
  assert.ok(academic.includes('europe_pmc'));
  assert.ok(academic.includes('crossref'));

  const health = getProviderHealthReport('test_user_health');
  assert.ok(Array.isArray(health.providers) && health.providers.length >= 10);
  assert.ok(health.budgets?.quick?.remaining > 0);
  // Ensure no secrets leaked
  const serialized = JSON.stringify(health);
  assert.ok(!serialized.includes('AIza'));
  assert.ok(!serialized.includes('gsk_'));
});

test('Per-user mode budgets decrement accurately', () => {
  const uid = `budget_test_${Date.now()}`;
  const before = getUserBudgetStatus(uid).quick.remaining;
  const res = checkAndConsumeBudget(uid, 'quick');
  assert.equal(res.allowed, true);
  const after = getUserBudgetStatus(uid).quick.remaining;
  assert.equal(after, before - 1);
});

test('Credibility scoring, deduplication, and inline citation validation prevent fabrication', () => {
  const duped = deduplicateAndRankSources(
    [
      {
        title: 'Attention Is All You Need',
        url: 'https://arxiv.org/abs/1706.03762?utm_source=test',
        provider: 'arXiv',
        sourceType: 'academic',
        year: 2017,
        doi: '10.48550/arXiv.1706.03762',
        doiVerified: true,
        citationCount: 90000,
        snippet: 'Transformer architecture replaces recurrence with self-attention mechanisms for sequence transduction.',
      },
      {
        title: 'Attention Is All You Need',
        url: 'https://arxiv.org/abs/1706.03762/',
        provider: 'arXiv',
        sourceType: 'academic',
        snippet: 'Duplicate entry.',
      },
      {
        title: 'Random Blog Post',
        url: 'https://example-blog.test/post',
        provider: 'Web',
        sourceType: 'web',
        snippet: 'Short.',
      },
    ],
    'transformer attention mechanism',
    10
  );

  assert.equal(duped.length, 2);
  assert.equal(duped[0].citationNumber, 1);
  assert.ok(scoreSourceCredibility(duped[0]) > scoreSourceCredibility(duped[1]));

  const checked = validateInlineCitations(
    'Transformers use self-attention [1] and outperform RNNs [2]. Fake claim [99].',
    duped
  );
  assert.equal(checked.citedCount, 2);
  assert.deepEqual(checked.removedInvalidCitations, [99]);
  assert.ok(!checked.cleanedReport.includes('[99]'));
});

test('Language detection supports English, Hindi, Hinglish, and Marathi', () => {
  assert.equal(detectLanguage('Compare AVL and Red-Black trees'), 'english');
  assert.equal(detectLanguage('डेटा स्ट्रक्चर क्या है और कैसे काम करता है'), 'hindi');
  assert.equal(detectLanguage('B+ tree kya hai aur iske fayde batao'), 'hinglish');
  assert.equal(detectLanguage('संगणक नेटवर्क कसे काम करते आणि त्याचे फायदे काय आहेत'), 'marathi');
});

test('Active run cancellation aborts controller cleanly', () => {
  const sid = `cancel_test_${Date.now()}`;
  const controller = registerActiveRun(sid, 'user_1');
  assert.equal(controller.signal.aborted, false);
  // Wrong user cannot stop
  assert.equal(stopActiveRun(sid, 'user_2'), false);
  assert.equal(controller.signal.aborted, false);
  // Owner can stop
  assert.equal(stopActiveRun(sid, 'user_1'), true);
  assert.equal(controller.signal.aborted, true);
});

test('TXT attachment parser extracts text cleanly', async () => {
  const att = await parseUploadedAttachment({
    originalname: 'notes.txt',
    mimetype: 'text/plain',
    buffer: Buffer.from('Sample research notes on distributed consensus and Raft.'),
  });
  assert.equal(att.kind, 'file');
  assert.equal(att.name, 'notes.txt');
  assert.ok(att.excerpt.includes('distributed consensus'));
});

test('PDF export generates a valid PDF buffer', async () => {
  const buf = await exportResearchPdfBuffer({
    title: 'Test Research Report',
    mode: 'quick',
    language: 'english',
    report: '# Test Report\n\nTransformers use self-attention [1].\n\n| Feature | Value |\n| --- | --- |\n| Speed | Fast |',
    sources: [
      { citationNumber: 1, title: 'Attention Is All You Need', url: 'https://arxiv.org/abs/1706.03762', provider: 'arXiv', year: '2017' },
    ],
  });
  assert.ok(Buffer.isBuffer(buf) && buf.length > 500);
  assert.equal(buf.subarray(0, 4).toString(), '%PDF');
});

test('Follow-up preserves old citations and skips duplicate and empty results', () => {
  const prior = [{ citationNumber: 3, url: 'https://example.org/a', title: 'Prior' }];
  const results = appendResearchSources(prior, [
    { url: prior[0].url, title: 'Duplicate', snippet: 'Repeated source' },
    { url: 'https://example.org/b', title: 'Missing excerpt' },
    { url: 'https://example.org/c', title: 'New evidence', snippet: 'A new source excerpt' },
  ], 'evidence');
  assert.deepEqual(results.map(s => s.citationNumber), [3, 4]);
  assert.equal(results[0], prior[0]);
  assert.equal(results[1].url, 'https://example.org/c');
});

test('A ranked follow-up can cite new results after a full 24-source report', () => {
  const prior = Array.from({ length: 24 }, (_, i) => ({ citationNumber: i + 1, url: 'https://example.org/' + i }));
  const extra = Array.from({ length: 10 }, (_, i) => ({
    title: 'Repo ' + i, url: 'https://github.com/demo/repo' + i, snippet: 'Example repository',
  }));
  const merged = appendResearchSources(prior, extra, 'best github repos');
  assert.equal(merged.length, 32);
  assert.deepEqual(merged.slice(0, 24), prior);
  assert.equal(merged[24].citationNumber, 25);
  assert.equal(appendResearchSources(prior, extra, 'more information').length, 24);
});

import { eligibleResearchModel, readResearchStream } from '../src/services/deepResearchModels.service.js';
import { buildResearchDocxBuffer } from '../src/services/deepResearchDocx.service.js';
import { buildResearchXlsxBuffer, buildResearchPptxBuffer } from '../src/services/deepResearchMultimodal.service.js';

test('Research model picker and fallback exclude audio, moderation and paid models', () => {
  const model = { modelId: 'chat', category: 'chat', tier: 'free', capabilities: ['text'] };
  assert.ok(eligibleResearchModel(model));
  for (const category of ['audio', 'safety']) assert.ok(!eligibleResearchModel({ ...model, category }));
  assert.ok(!eligibleResearchModel({ ...model, tier: 'paid' }));
});

test('Provider SSE handles fragmented UTF-8, multiple events, and hidden thoughts', async () => {
  for (const provider of ['groq', 'openrouter', 'gemini']) {
    const parts = ['नमस्ते', ' world [1]'];
    const lines = parts.map(text => 'data: ' + JSON.stringify(provider === 'gemini'
      ? { candidates: [{ content: { parts: [{ thought: true, text: 'private' }, { text }] } }] }
      : { choices: [{ delta: { content: text } }] }));
    const bytes = new TextEncoder().encode(lines.join('\r\n\r\n') + '\n\ndata: [DONE]');
    const body = new ReadableStream({ start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    } });
    const chunks = [];
    assert.equal(await readResearchStream({ body }, provider, chunk => chunks.push(chunk)), parts.join(''));
    assert.deepEqual(chunks, parts);
  }
});

test('Research exports contain the expected Office document parts', async () => {
  const session = { title: 'Test', question: 'Question', report: '## Findings\nText [1]', sources: [] };
  for (const [build, part] of [[buildResearchDocxBuffer, 'word/document.xml'], [buildResearchXlsxBuffer, 'xl/workbook.xml'], [buildResearchPptxBuffer, 'ppt/presentation.xml']]) {
    const bytes = Buffer.from(await build(session));
    assert.equal(bytes.subarray(0, 2).toString(), 'PK');
    assert.ok(bytes.includes(part), part);
  }
});

test('Only citations to provided document excerpts survive validation', () => {
  const result = validateInlineCitations('A [DOC att_1] B [DOC missing]', [], [{ id: 'att_1' }]);
  assert.equal(result.cleanedReport.trim(), 'A [DOC att_1] B');
});

test('Ranked answers keep retrieved links and remove invented destinations and images', () => {
  const sources = [{ citationNumber: 1, url: 'https://example.org/list', destinations: ['https://example.org/tool/'] }];
  const markdown = '1. **[Tool](https://example.org/tool)**<br>Useful for design. [1]\n' +
    '[Article](https://example.org/list) [Fake](https://example.org/invented) ![Pixel](https://example.org/tool/) [99]';
  const result = validateInlineCitations(markdown, sources, [], true);
  assert.match(result.cleanedReport, /\[Tool\]\(https:\/\/example.org\/tool\)/);
  assert.match(result.cleanedReport, /\[Article\]\(https:\/\/example.org\/list\)/);
  assert.doesNotMatch(result.cleanedReport, /invented|!\[Pixel\]|\[99\]/);
  assert.equal(result.citedCount, 1);
  assert.match(validateInlineCitations(markdown, sources).cleanedReport, /invented/);
});

test('Bilingual document commands choose the requested format', () => {
  for (const text of ['make slides about Java', 'Java ki PPT banao', 'प्रेजेंटेशन बनाओ']) {
    assert.equal(detectDocumentIntent(text).outputFormat, 'pptx');
  }
  assert.equal(detectDocumentIntent('पीडीएफ बनाओ').outputFormat, 'pdf');
});

test('PowerPoint preserves unheaded text, tables and sections beyond slide ten', async () => {
  const report = ['Start of answer', '|Language|Type|', '|Java|Static|',
    ...Array.from({ length: 13 }, (_, i) => '## Topic ' + i + '\n- Detail ' + i),
    'Last point'].join('\n');
  const ppt = await buildResearchPptxBuffer({ title: 'Study', report });
  for (const marker of ['ppt/slides/slide11.xml', 'Start of answer', 'Java|Static', 'Last point']) {
    assert.ok(ppt.includes(marker), marker);
  }
});

test('Alternate numeric citation brackets use the same link and validation rules', () => {
  const result = validateInlineCitations('Answer \u30101\u3011. Invalid \u30109\u3011.', [{ citationNumber: 1 }]);
  assert.equal(result.cleanedReport, 'Answer [1]. Invalid .');
  assert.equal(result.citedCount, 1);
  assert.deepEqual(result.removedInvalidCitations, [9]);
});

test('Roman Hinglish and explicit output requests are distinct', () => {
  assert.equal(detectLanguage('short me btao aur fix kro'), 'hinglish');
  assert.equal(detectLanguage('React kya hai? Reply in English'), 'english');
  assert.equal(detectLanguage('Explain in Hinglish'), 'hinglish');
  assert.equal(detectLanguage('React kya hai Hindi mein batao'), 'hindi');
  assert.equal(detectLanguage('Answer in Hindi in Roman script'), 'hinglish');
  assert.equal(detectLanguage('What is Hindi literature?'), 'english');
});
