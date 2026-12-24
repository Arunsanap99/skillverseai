import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearCapabilityCache,
  createLiveTalkingOffer,
  detectProviderCapability,
  getLiveTalkingStatus,
} from '../src/services/wav2lip.service.js';
import {
  createInterviewSession,
  finalizeInterview,
  getSessionById,
  getUserHistory,
  handleInterviewTurn,
} from '../src/controllers/interview.controller.js';

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

const jsonResponse = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const htmlResponse = (html = '<html></html>', status = 200) =>
  new Response(html, {
    status,
    headers: { 'content-type': 'text/html' },
  });

test.beforeEach(() => {
  clearCapabilityCache();
});

test('explicit provider capability config overrides probing with zero network calls', async () => {
  let called = 0;
  const fetchImpl = async () => {
    called += 1;
    throw new Error('Should not be called');
  };

  const clipCap = await detectProviderCapability('https://avatar.custom.example', {
    explicitMode: 'clip',
    fetchImpl,
  });
  assert.equal(clipCap.mode, 'clip');
  assert.equal(clipCap.realtimeWebRTC, false);
  assert.equal(clipCap.source, 'config');

  const rtcCap = await detectProviderCapability('https://avatar.custom.example', {
    explicitMode: 'webrtc',
    fetchImpl,
  });
  assert.equal(rtcCap.mode, 'webrtc');
  assert.equal(rtcCap.realtimeWebRTC, true);
  assert.equal(rtcCap.source, 'config');
  assert.equal(called, 0);
});

test('verified /gradio_api/info probe detects clip-only provider on any domain', async () => {
  const requested = [];
  const fetchImpl = async (url) => {
    requested.push(String(url));
    if (String(url).endsWith('/gradio_api/info')) {
      return jsonResponse({
        named_endpoints: {
          '/lipsync': {},
          '/health': {},
        },
      });
    }
    return htmlResponse('ok', 200);
  };

  const cap = await detectProviderCapability('https://avatar.custom.example', {
    fetchImpl,
    skipCache: true,
  });
  assert.equal(cap.mode, 'clip');
  assert.equal(cap.realtimeWebRTC, false);
  assert.equal(cap.source, 'endpoint_probe');
  assert.deepEqual(cap.endpoints, ['/lipsync', '/health']);
  assert.equal(requested.length, 1);
  assert.match(requested[0], /\/gradio_api\/info$/);
});

test('clip-only provider NEVER receives WebRTC POST /offer request', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET' });
    if (String(url).startsWith('https://avatar.custom.example/gradio_api/info')) {
      return jsonResponse({ named_endpoints: { '/lipsync': {}, '/health': {} } });
    }
    if (String(url).startsWith('http://127.0.0.1:8010/')) {
      throw new Error('ECONNREFUSED');
    }
    throw new Error(`Unexpected call: ${url}`);
  };

  await assert.rejects(
    () =>
      createLiveTalkingOffer(
        { sdp: 'v=0\r\n', type: 'offer', avatarId: 'ananya-deshmukh', prefer: 'auto' },
        {
          remoteUrl: 'https://avatar.custom.example',
          localUrl: 'http://127.0.0.1:8010',
          fetchImpl,
          skipCache: true,
        }
      ),
    /CLIP_MODE_ONLY/
  );

  const offerCalls = calls.filter((c) => c.url.endsWith('/offer'));
  assert.equal(offerCalls.length, 0, 'Clip-only provider must never receive /offer');
});

test('capability probe timeout and unavailable GPU report preview-fallback cleanly', async () => {
  const fetchImpl = async (_url, init = {}) => {
    if (init.signal) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }
    throw new Error('Network down');
  };

  const cap = await detectProviderCapability('https://slow-gpu.example', {
    fetchImpl,
    timeoutMs: 20,
    skipCache: true,
  });
  assert.equal(cap.mode, 'unknown');
  assert.equal(cap.realtimeWebRTC, false);
  assert.equal(cap.source, 'probe_error');
  assert.equal(cap.error, 'timeout');

  const status = await getLiveTalkingStatus({
    remoteUrl: 'https://slow-gpu.example',
    localUrl: 'http://127.0.0.1:8010',
    fetchImpl,
    skipCache: true,
  });
  assert.equal(status.mode, 'preview-fallback');
  assert.equal(status.realtimeWebRTC, false);
  assert.equal(status.activePriority, 'preview-fallback');
});

test('status reports clip mode when remote clip endpoint is reachable and WebRTC is unavailable', async () => {
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u === 'https://clip-node.example/') return htmlResponse('Gradio', 200);
    if (u === 'https://clip-node.example/gradio_api/info') {
      return jsonResponse({ named_endpoints: { '/lipsync': {}, '/health': {} } });
    }
    throw new Error('ECONNREFUSED');
  };

  const status = await getLiveTalkingStatus({
    remoteUrl: 'https://clip-node.example',
    localUrl: 'http://127.0.0.1:8010',
    fetchImpl,
    skipCache: true,
  });
  assert.equal(status.mode, 'clip');
  assert.equal(status.realtimeWebRTC, false);
  assert.equal(status.activePriority, 'remote-clip');
  assert.equal(status.remote.capabilitySource, 'endpoint_probe');
});

test('complete interview lifecycle works independently of avatar availability', async () => {
  const userA = { uid: `test-candidate-a-${Date.now()}`, name: 'Test Candidate A', email: 'a@example.test' };
  const userB = { uid: `test-candidate-b-${Date.now()}`, name: 'Test Candidate B', email: 'b@example.test' };

  // 1. Create interview session
  const createRes = createMockRes();
  await createInterviewSession(
    {
      user: userA,
      body: {
        role: 'Software Engineer',
        difficulty: 'medium',
        interviewType: 'technical',
        durationMinutes: 15,
        personaId: 'ananya-deshmukh',
      },
    },
    createRes
  );
  assert.equal(createRes.statusCode, 201);
  assert.equal(createRes.body?.success, true);
  const plan = createRes.body.data;
  const interviewId = plan?.interviewId || plan?.id;
  assert.ok(interviewId, 'Session must return an interviewId');
  assert.ok(Array.isArray(plan?.questions) && plan.questions.length > 0, 'Session must include questions');

  const firstQuestion =
    typeof plan.questions[0] === 'string'
      ? plan.questions[0]
      : plan.questions[0]?.question || plan.questions[0]?.text || 'Explain REST vs GraphQL.';

  // 2. Submit answer and receive follow-up / next response
  const turnRes = createMockRes();
  await handleInterviewTurn(
    {
      user: userA,
      body: {
        interviewId,
        questionIndex: 0,
        question: firstQuestion,
        candidateAnswer: 'REST uses resource-based HTTP endpoints while GraphQL uses a single typed schema query endpoint.',
        conversationHistory: [],
        role: 'Software Engineer',
        language: 'en',
        personaId: 'ananya-deshmukh',
        remainingSeconds: 600,
      },
    },
    turnRes
  );
  assert.equal(turnRes.statusCode, 200);
  assert.equal(turnRes.body?.success, true);
  assert.ok(turnRes.body?.data, 'Turn response must contain data');

  // 3. Evaluate & save transcript/report
  const evalRes = createMockRes();
  await finalizeInterview(
    {
      user: userA,
      body: {
        interviewId,
        config: { role: 'Software Engineer', difficulty: 'medium', interviewType: 'technical' },
        transcripts: [
          { role: 'interviewer', text: firstQuestion },
          { role: 'candidate', text: 'REST uses resource-based HTTP endpoints while GraphQL lets clients request exact fields.' },
        ],
        codeSubmissions: [],
        durationSeconds: 180,
      },
    },
    evalRes
  );
  assert.equal(evalRes.statusCode, 200);
  assert.equal(evalRes.body?.success, true);
  assert.ok(evalRes.body?.data, 'Evaluation report must be returned');

  // 4. Reload session by ID & history (same user)
  const sessionRes = createMockRes();
  await getSessionById({ user: userA, params: { id: interviewId }, query: {} }, sessionRes);
  assert.equal(sessionRes.statusCode, 200);
  assert.equal(sessionRes.body?.success, true);

  const histRes = createMockRes();
  await getUserHistory({ user: userA, query: {} }, histRes);
  assert.equal(histRes.statusCode, 200);
  assert.ok(Array.isArray(histRes.body?.data) && histRes.body.data.length >= 1, 'History must contain finalized report');

  // 5. Cross-user isolation check on history
  const crossRes = createMockRes();
  await getUserHistory({ user: userB, query: { studentId: userA.uid } }, crossRes);
  assert.equal(crossRes.statusCode, 403);
});
