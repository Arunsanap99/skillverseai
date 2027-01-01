import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { PDFParse } from 'pdf-parse';
import { isAllowedOrigin } from '../src/app.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { needsWebResearch, answerStudyChat } from '../src/services/deepResearchEngine.service.js';
import { studyRepository } from '../src/services/studyStudio.service.js';

function createMockRes() {
  const headers = new Map();
  let statusCode = 200;
  let body = null;
  return {
    headers,
    getStatus: () => statusCode,
    getBody: () => body,
    setHeader(k, v) { headers.set(k.toLowerCase(), v); },
    getHeader(k) { return headers.get(k.toLowerCase()); },
    append(k, v) {
      const key = k.toLowerCase();
      const prev = headers.get(key);
      headers.set(key, prev ? `${prev}, ${v}` : v);
    },
    status(code) { statusCode = code; return this; },
    json(payload) { body = payload; return this; },
  };
}

describe('CORS & Error Handler', () => {
  it('allows localhost in non-production and never returns wildcard *', () => {
    const req = { headers: { origin: 'http://localhost:5173' }, originalUrl: '/api/v1/study/documents', method: 'GET' };
    const res = createMockRes();
    errorHandler(new Error('boom'), req, res, () => {});
    assert.equal(res.getStatus(), 500);
    assert.equal(res.getHeader('access-control-allow-origin'), 'http://localhost:5173');
    assert.notEqual(res.getHeader('access-control-allow-origin'), '*');
    assert.equal(res.getHeader('access-control-allow-credentials'), 'true');
  });

  it('does not attach CORS headers for untrusted origins', () => {
    assert.equal(isAllowedOrigin('https://evil.example.com'), false);
    const req = { headers: { origin: 'https://evil.example.com' }, originalUrl: '/api/v1/study/documents', method: 'GET' };
    const res = createMockRes();
    errorHandler(Object.assign(new Error('CORS forbidden'), { statusCode: 403 }), req, res, () => {});
    assert.equal(res.getHeader('access-control-allow-origin'), undefined);
  });
});

describe('Deep Research Auto-Mode Routing', () => {
  it('routes greetings and simple Hinglish small-talk directly without web browsing', () => {
    for (const msg of ['hi', 'Hello!', 'Namaste', 'kaise ho', 'kya haal hai', 'thanks', 'Explain binary search time complexity']) {
      assert.equal(needsWebResearch(msg), false, `Expected direct route for: "${msg}"`);
    }
  });

  it('routes explicit URLs and current/search queries to web browsing', () => {
    for (const msg of [
      'https://example.com/pricing',
      'latest React 19 release notes 2026',
      'search best free cloud hosting',
      'compare best platforms for DSA practice',
    ]) {
      assert.equal(needsWebResearch(msg), true, `Expected web browse for: "${msg}"`);
    }
  });
});

describe('Deep Research Conversation Security & Continuity', () => {
  it('enforces user ownership on existing sessions', async () => {
    const owner = 'uid_owner_test_dr';
    const other = 'uid_other_test_dr';
    const sid = `res_test_own_${Date.now()}`;
    await studyRepository.saveDoc('studyResearchSessions', sid, {
      id: sid,
      userId: owner,
      title: 'Private Chat',
      question: 'Hello',
      mode: 'chat',
      status: 'completed',
      createdAt: new Date().toISOString(),
      conversation: [{ id: 'm1', role: 'user', content: 'Hello', createdAt: new Date().toISOString() }],
    });
    await assert.rejects(
      () => answerStudyChat(other, { question: 'Try stealing', sessionId: sid }),
      (err) => err.statusCode === 404
    );
    await studyRepository.deleteDocById('studyResearchSessions', sid).catch(() => {});
  });

  it('deduplicates completed retries sharing the same requestId', async () => {
    const uid = 'uid_dedup_test_dr';
    const sid = `res_test_dedup_${Date.now()}`;
    const reqId = `req_${Date.now()}`;
    await studyRepository.saveDoc('studyResearchSessions', sid, {
      id: sid,
      userId: uid,
      title: 'Dedup Chat',
      question: 'What is JWT?',
      mode: 'chat',
      status: 'completed',
      createdAt: new Date().toISOString(),
      conversation: [
        { id: 'u1', role: 'user', content: 'What is JWT?', requestId: reqId },
        { id: 'a1', role: 'assistant', content: 'JSON Web Token', status: 'completed', requestId: reqId },
      ],
    });
    const out = await answerStudyChat(uid, { question: 'What is JWT?', sessionId: sid, requestId: reqId });
    assert.equal(out.conversation.length, 2);
    await studyRepository.deleteDocById('studyResearchSessions', sid).catch(() => {});
  });

  it('preserves user turn and marks assistant reply stopped when aborted immediately', async () => {
    const uid = 'uid_abort_test_dr';
    const sid = `res_test_abort_${Date.now()}`;
    await studyRepository.saveDoc('studyResearchSessions', sid, {
      id: sid,
      userId: uid,
      title: 'Abort Chat',
      question: 'First',
      mode: 'chat',
      status: 'completed',
      createdAt: new Date().toISOString(),
      conversation: [
        { id: 'u0', role: 'user', content: 'First' },
        { id: 'a0', role: 'assistant', content: 'First reply', status: 'completed' },
      ],
    });
    const controller = new AbortController();
    controller.abort();
    const saved = await answerStudyChat(
      uid,
      { question: 'Second aborted prompt', sessionId: sid, kind: 'web' },
      { signal: controller.signal }
    );
    assert.equal(saved.conversation.length, 4);
    assert.equal(saved.conversation[0].content, 'First');
    assert.equal(saved.conversation[2].content, 'Second aborted prompt');
    assert.equal(saved.conversation[3].status, 'stopped');
    await studyRepository.deleteDocById('studyResearchSessions', sid).catch(() => {});
  });
});

describe('Node.js PDF Text Extraction Fallback (pdf-parse v2)', () => {
  it('extracts real page text from an uploaded PDF without Python', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    page.drawText('Apna College Full Stack Certificate 2027', { x: 40, y: 700, size: 16, font });
    const bytes = await doc.save();

    const parser = new PDFParse({ data: bytes });
    try {
      const parsed = await parser.getText();
      assert.equal(parsed.total, 1);
      assert.match(parsed.pages[0].text, /Apna College Full Stack Certificate 2027/);
    } finally {
      await parser.destroy();
    }
  });
});
