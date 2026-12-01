import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import WebSocket from 'ws';
import {
  GeminiLiveSessionService,
  detectVoiceConversationLanguage,
  resolveVoiceHistoryLanguage,
  getSilenceReminderPhrase,
  buildSilenceReminderInstruction,
} from '../src/services/geminiLiveSession.service.js';
import { buildVoiceSystemPrompt, aiPlacementAssistantService } from '../src/services/aiPlacementAssistant.service.js';
import { env } from '../src/config/env.js';

test('GeminiLiveSession: create, verify, and renew short-lived HMAC session tickets without leaking keys', () => {
  const originalKey = env.GEMINI_API_KEY;
  env.GEMINI_API_KEY = originalKey || 'test-only-placeholder-key-not-used-externally';

  try {
    const service = new GeminiLiveSessionService();
    const ticket = service.createSessionTicket({
      userId: 'user_abc_123',
      origin: 'http://localhost:5173',
    });

    assert.ok(ticket.sessionId.startsWith('vs_'));
    assert.ok(ticket.token.includes('.'));
    assert.equal(ticket.wsPath, '/api/v1/voice/live');
    assert.equal(ticket.inputSampleRate, 16000);
    assert.equal(ticket.outputSampleRate, 24000);
    assert.equal(JSON.stringify(ticket).includes(env.GEMINI_API_KEY), false);

    const verified = service.verifySessionTicket(ticket.token);
    assert.equal(verified.valid, true);
    assert.equal(verified.payload.sid, ticket.sessionId);
    assert.equal(verified.payload.uid, 'user_abc_123');

    const tampered = service.verifySessionTicket(`${ticket.token}x`);
    assert.equal(tampered.valid, false);
    assert.equal(tampered.code, 'UNAUTHORIZED');

    const expiredToken = service.signPayload({
      sid: 'vs_expired',
      uid: 'u1',
      iat: Date.now() - 120000,
      exp: Date.now() - 5000,
    });
    const expiredCheck = service.verifySessionTicket(expiredToken);
    assert.equal(expiredCheck.valid, false);
    assert.equal(expiredCheck.code, 'SESSION_EXPIRED');

    const renewed = service.renewSessionTicket(ticket.token, { userId: 'user_abc_123' });
    assert.equal(renewed.sessionId, ticket.sessionId);
    assert.ok(renewed.expiresAtMs >= ticket.expiresAtMs);
    assert.equal(service.verifySessionTicket(renewed.token).valid, true);
  } finally {
    env.GEMINI_API_KEY = originalKey;
  }
});

test('GeminiLiveSession: validates trusted localhost and CLIENT_ORIGIN origins', () => {
  const service = new GeminiLiveSessionService();
  assert.equal(service.isOriginAllowed('http://localhost:5173'), true);
  assert.equal(service.isOriginAllowed('http://localhost:5175'), true);
  assert.equal(service.isOriginAllowed('http://127.0.0.1:5173'), true);
  assert.equal(service.isOriginAllowed(''), true);
  assert.equal(service.isOriginAllowed('https://evil-phishing-site.example'), false);
});

test('Adaptive voice instruction covers personalities, unannounced switching, languages, and memory', () => {
  const prompt = buildVoiceSystemPrompt('ananya');
  assert.match(prompt, /Anaya/i);
  assert.match(prompt, /ADAPTIVE PERSONALITY/i);
  assert.match(prompt, /interview coach/i);
  assert.match(prompt, /empathetic listener/i);
  assert.match(prompt, /English, Hindi, or Hinglish/i);
  assert.match(prompt, /without ever announcing it/i);
  assert.match(prompt, /Arun Sanap/i);
});

test('GeminiLiveSession: setup payload enforces voice selection (Aarav vs Anaya), AUDIO config, VAD, and session memory', () => {
  const service = new GeminiLiveSessionService();
  const prevVoice = env.GEMINI_LIVE_VOICE;
  env.GEMINI_LIVE_VOICE = 'Aoede';

  try {
    const aaravPayload = service.buildSetupPayload({
      voiceAgentId: 'aarav',
      activeContext: { title: 'DSA Practice', topic: 'Trees' },
      history: [
        { role: 'user', content: 'What is BFS?' },
        { role: 'assistant', content: 'Breadth-first search visits nodes level by level.' },
      ],
    });
    assert.equal(aaravPayload.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Puck');
    assert.match(aaravPayload.setup.model, /^models\/gemini-/);
    assert.deepEqual(aaravPayload.setup.generationConfig.responseModalities, ['AUDIO']);
    assert.equal(aaravPayload.setup.generationConfig.thinkingConfig.thinkingBudget, 0);
    assert.equal(aaravPayload.setup.realtimeInputConfig.automaticActivityDetection.disabled, false);
    assert.equal(aaravPayload.setup.realtimeInputConfig.automaticActivityDetection.silenceDurationMs, 750);
    assert.equal(aaravPayload.setup.realtimeInputConfig.automaticActivityDetection.endOfSpeechSensitivity, 'END_SENSITIVITY_LOW');
    assert.equal(aaravPayload.setup.realtimeInputConfig.activityHandling, 'START_OF_ACTIVITY_INTERRUPTS');
    assert.ok('inputAudioTranscription' in aaravPayload.setup);
    assert.ok('outputAudioTranscription' in aaravPayload.setup);
    const sysText = aaravPayload.setup.systemInstruction.parts[0].text;
    assert.match(sysText, /DSA Practice/);
    assert.match(sysText, /Breadth-first search visits nodes level by level/);

    const anayaPayload = service.buildSetupPayload({ voiceAgentId: 'anaya', history: [] });
    assert.equal(anayaPayload.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Aoede');
  } finally {
    env.GEMINI_LIVE_VOICE = prevVoice;
  }
});

test('Skillio text chat intent routing handles interview prep, empathy, code-only, follow-ups, and strips robotic openers', () => {
  assert.equal(aiPlacementAssistantService.analyzeUserIntent('Give only Python code for reversing a linked list.', []).type, 'CODE_ONLY');
  assert.equal(aiPlacementAssistantService.analyzeUserIntent('How should I answer tell me about yourself in an interview?', []).type, 'INTERVIEW_PREP');
  assert.equal(aiPlacementAssistantService.analyzeUserIntent('I am feeling stressed before my coding round', []).type, 'EMPATHETIC_SUPPORT');
  assert.equal(
    aiPlacementAssistantService.analyzeUserIntent('Now give its space complexity', [
      { role: 'user', content: 'Explain binary search' },
      { role: 'assistant', content: 'Binary search halves the sorted search range.' },
    ]).type,
    'FOLLOW_UP'
  );
  const cleaned = aiPlacementAssistantService.validateAndCleanResponse('Great question! Binary search runs in O(log n) time.', { type: 'SHORT_DEFINITION' });
  assert.equal(cleaned, 'Binary search runs in O(log n) time.');
});

async function invokeExpressApp(app, { method = 'GET', url = '/api/v1/health', headers = {}, body } = {}) {
  const http = await import('node:http');
  const { Readable } = await import('node:stream');

  return new Promise((resolve, reject) => {
    const payloadBuf =
      body !== undefined
        ? Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8')
        : null;

    const req = Readable.from(payloadBuf ? [payloadBuf] : []);
    Object.assign(req, {
      method,
      url,
      httpVersion: '1.1',
      httpVersionMajor: 1,
      httpVersionMinor: 1,
      socket: { remoteAddress: '127.0.0.1', encrypted: false },
      connection: { remoteAddress: '127.0.0.1' },
      headers: Object.fromEntries(
        Object.entries({
          ...(payloadBuf
            ? {
                'content-type': 'application/json',
                'content-length': String(payloadBuf.length),
              }
            : {}),
          ...headers,
        }).map(([k, v]) => [k.toLowerCase(), v])
      ),
    });

    const outChunks = [];
    const res = new http.ServerResponse(req);
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) {
        outChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
      }
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk && typeof chunk !== 'function') {
        outChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
      }
      const result = origEnd(chunk, encoding, cb);
      const bodyText = Buffer.concat(outChunks).toString('utf8');
      let json = null;
      try {
        json = bodyText ? JSON.parse(bodyText) : null;
      } catch {}
      resolve({ status: res.statusCode, headers: res.getHeaders(), text: bodyText, json });
      return result;
    };

    res.on('error', reject);
    app(req, res);
  });
}

test('CORS middleware allows dev localhost ports and rejects untrusted origins with 403 (never 500)', async () => {
  const { app } = await import('../src/app.js');

  const devRes = await invokeExpressApp(app, {
    method: 'GET',
    url: '/api/v1/health',
    headers: { Origin: 'http://localhost:5175' },
  });
  assert.equal(devRes.status, 200);

  const evilRes = await invokeExpressApp(app, {
    method: 'GET',
    url: '/api/v1/health',
    headers: { Origin: 'https://untrusted-site.example' },
  });
  assert.equal(evilRes.status, 403);
  assert.equal(evilRes.json?.error?.code, 'CORS_FORBIDDEN');
});

test('Live voice session provisioning enforces clean provider status codes across auto, gemini, and exhausted openai', async () => {
  const { app } = await import('../src/app.js');
  const url = '/api/v1/ai-assistant/voice/live-session';

  for (const pref of ['auto', 'gemini', 'llama']) {
    const r = await invokeExpressApp(app, {
      method: 'POST',
      url,
      headers: { Origin: 'http://localhost:5175' },
      body: { modelPreference: pref },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json?.success, true);
    assert.ok(r.json?.data?.token);
  }

  const openaiRes = await invokeExpressApp(app, {
    method: 'POST',
    url,
    headers: { Origin: 'http://localhost:5175' },
    body: { modelPreference: 'openai' },
  });
  assert.equal(openaiRes.status, 502);
  assert.equal(openaiRes.json?.code, 'PROVIDER_QUOTA_EXHAUSTED');
});

test('Silence Reminder: language detection, welcome-banner immunity, and Hindi/English phrasing', () => {
  const welcomeWithoutId =
    'Hello. I am **Skillio**, your placement mentor.\n\nAsk anything in English, Hindi, or Marathi, or choose a prompt below.';
  assert.equal(detectVoiceConversationLanguage(welcomeWithoutId, null), null);
  assert.equal(resolveVoiceHistoryLanguage([{ role: 'assistant', content: welcomeWithoutId }], 'english'), 'english');

  assert.equal(detectVoiceConversationLanguage('Explain binary search trees with an example', null), 'english');
  assert.equal(detectVoiceConversationLanguage('I study the sun and heap algorithms', null), 'english');
  assert.equal(detectVoiceConversationLanguage('बाइनरी सर्च क्या होता है?', null), 'hindi');
  assert.equal(detectVoiceConversationLanguage('Python kya hai bhai explain karo', null), 'hindi');
  assert.equal(detectVoiceConversationLanguage('Explain polymorphism in Hindi', null), 'hindi');
  assert.equal(detectVoiceConversationLanguage('मराठीत समजावून सांगा', null), 'marathi');

  // Short ambiguous acknowledgments retain current Hindi conversation language
  const hindiTurns = [
    { role: 'user', content: 'बाइनरी सर्च समझाओ' },
    { role: 'assistant', content: 'बाइनरी सर्च सॉर्टेड एरे पर काम करता है।' },
    { role: 'user', content: 'Okay' },
  ];
  assert.equal(resolveVoiceHistoryLanguage(hindiTurns, 'english'), 'hindi');

  // Switching explicitly back to English updates active conversation language
  const switchedToEnglish = [
    ...hindiTurns,
    { role: 'user', content: 'Now talk in English and explain merge sort' },
    { role: 'assistant', content: 'Merge sort splits the array into halves and merges sorted parts.' },
  ];
  assert.equal(resolveVoiceHistoryLanguage(switchedToEnglish, 'hindi'), 'english');

  assert.equal(getSilenceReminderPhrase({ language: 'english', voiceAgentId: 'aarav' }), "Hey, I'm still here, take your time.");
  assert.equal(getSilenceReminderPhrase({ language: 'hindi', voiceAgentId: 'aarav' }), 'हाँ, बोलो। मैं सुन रहा हूँ।');
  assert.equal(getSilenceReminderPhrase({ language: 'hindi', voiceAgentId: 'anaya' }), 'हाँ, बोलो। मैं सुन रही हूँ।');
  assert.match(buildSilenceReminderInstruction({ language: 'hindi', voiceAgentId: 'aarav' }), /हाँ, बोलो। मैं सुन रहा हूँ।/);
});

function createMockWebSocket() {
  const sock = new EventEmitter();
  sock.readyState = WebSocket.OPEN;
  sock.sent = [];
  sock.send = (raw) => {
    sock.sent.push(JSON.parse(raw.toString()));
    sock.emit('__sent', raw.toString());
  };
  sock.close = () => {
    sock.readyState = WebSocket.CLOSED;
    sock.emit('close', 1000, Buffer.from(''));
  };
  sock.terminate = () => sock.close();
  sock.ping = () => {};
  return sock;
}

test('Silence Reminder Relay: speaks voice reminder without leaking text or corrupting history, and cancels on speech', async () => {
  const originalKey = env.GEMINI_API_KEY;
  env.GEMINI_API_KEY = originalKey || 'test-only-placeholder-key-not-used-externally';

  const relayMessagesReceivedByUpstream = [];
  let mockUpstreamWs = null;

  const service = new GeminiLiveSessionService({
    createUpstreamWebSocket: () => {
      mockUpstreamWs = createMockWebSocket();
      mockUpstreamWs.on('__sent', (rawStr) => {
        const parsed = JSON.parse(rawStr);
        relayMessagesReceivedByUpstream.push(parsed);

        if (parsed.setup) {
          mockUpstreamWs.emit('message', Buffer.from(JSON.stringify({ setupComplete: {} })));
          return;
        }

        const clientText = parsed.clientContent?.turns?.[0]?.parts?.[0]?.text || '';
        if (clientText.includes('[SILENCE REMINDER]')) {
          mockUpstreamWs.emit('message', Buffer.from(JSON.stringify({
            serverContent: {
              outputTranscription: { text: 'हाँ, बोलो। मैं सुन रहा हूँ।' },
              modelTurn: {
                parts: [
                  { inlineData: { mimeType: 'audio/pcm;rate=24000', data: Buffer.from([1, 2, 3, 4]).toString('base64') } },
                ],
              },
            },
          })));
          mockUpstreamWs.emit('message', Buffer.from(JSON.stringify({ serverContent: { turnComplete: true } })));
        }
      });
      queueMicrotask(() => mockUpstreamWs.emit('open'));
      return mockUpstreamWs;
    },
  });

  service.attach(null);
  const clientWs = createMockWebSocket();

  try {
    const ticket = service.createSessionTicket({
      userId: 'user_silence_test',
      origin: 'http://localhost:5173',
    });

    service.wss.emit('connection', clientWs, {
      url: `/api/v1/voice/live?token=${encodeURIComponent(ticket.token)}`,
      headers: { origin: 'http://localhost:5173' },
      socket: { remoteAddress: '127.0.0.1' },
    });

    // 1. Initialize in a Hindi conversation
    clientWs.emit('message', Buffer.from(JSON.stringify({
      type: 'init',
      voiceAgentId: 'aarav',
      history: [{ role: 'user', content: 'Recursion kya hai?' }],
    })));

    await new Promise((r) => setTimeout(r, 20));
    assert.ok(clientWs.sent.some((m) => m.type === 'gemini_live_ready'));

    // 2. Verify greet stays untouched
    clientWs.emit('message', Buffer.from(JSON.stringify({ type: 'greet' })));
    await new Promise((r) => setTimeout(r, 15));
    assert.ok(
      relayMessagesReceivedByUpstream.some((m) =>
        m.clientContent?.turns?.[0]?.parts?.[0]?.text?.includes('Greet the student warmly')
      )
    );

    // 3. Trigger silence_reminder after timeout -> must play Hindi audio with ZERO ai_transcript text on screen
    clientWs.emit('message', Buffer.from(JSON.stringify({ type: 'silence_reminder' })));
    await new Promise((r) => setTimeout(r, 25));

    assert.ok(
      relayMessagesReceivedByUpstream.some((m) =>
        m.clientContent?.turns?.[0]?.parts?.[0]?.text?.includes('हाँ, बोलो। मैं सुन रहा हूँ।')
      )
    );
    const aiTranscripts = clientWs.sent.filter((m) => m.type === 'ai_transcript');
    assert.equal(aiTranscripts.length, 0, 'Silence reminder must never emit on-screen ai_transcript');

    const reminderAudio = clientWs.sent.find((m) => m.type === 'ai_audio' && m.isSilenceReminder);
    assert.ok(reminderAudio?.data, 'Silence reminder audio must stream normally');

    const reminderTurnDone = clientWs.sent.find((m) => m.type === 'ai_turn_complete' && m.isSilenceReminder);
    assert.equal(reminderTurnDone.fullText, '', 'Silence reminder must not append text to chat history');

    // 4. Switch conversation back to English cleanly, then trigger English reminder
    clientWs.emit('message', Buffer.from(JSON.stringify({
      type: 'text_turn',
      text: 'Now talk in English and explain stacks',
    })));
    mockUpstreamWs.emit('message', Buffer.from(JSON.stringify({
      serverContent: {
        outputTranscription: { text: 'A stack follows last in first out order.' },
        turnComplete: true,
      },
    })));
    await new Promise((r) => setTimeout(r, 15));
    clientWs.emit('message', Buffer.from(JSON.stringify({ type: 'silence_reminder' })));
    await new Promise((r) => setTimeout(r, 25));
    assert.ok(
      relayMessagesReceivedByUpstream.some((m) =>
        m.clientContent?.turns?.[0]?.parts?.[0]?.text?.includes("Hey, I'm still here, take your time.")
      ),
      'Conversation switched to English should trigger English silence reminder'
    );

    // 5. Recent user pcm_audio blocks a colliding silence_reminder immediately
    const upstreamCountBeforePcm = relayMessagesReceivedByUpstream.length;
    clientWs.emit('message', Buffer.from(JSON.stringify({
      type: 'pcm_audio',
      data: Buffer.from([10, 20, 30, 40]).toString('base64'),
    })));
    clientWs.emit('message', Buffer.from(JSON.stringify({ type: 'silence_reminder', language: 'english' })));
    await new Promise((r) => setTimeout(r, 20));
    const newClientContents = relayMessagesReceivedByUpstream
      .slice(upstreamCountBeforePcm)
      .filter((m) => m.clientContent?.turns?.[0]?.parts?.[0]?.text?.includes('[SILENCE REMINDER]'));
    assert.equal(newClientContents.length, 0, 'Silence reminder must never interrupt active user audio');
  } finally {
    clientWs.close();
    service.wss?.close();
    env.GEMINI_API_KEY = originalKey;
  }
});
