import crypto from 'crypto';
import WebSocket, { WebSocketServer } from 'ws';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { buildVoiceSystemPrompt } from './aiPlacementAssistant.service.js';
import { buildPersistentSystemInstruction } from './aiInterview.service.js';
import { detectPlatformCommand, runPlatformTool } from './skillioPlatformTools.service.js';

const GEMINI_LIVE_WS_ENDPOINT =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

const PERSONA_TO_GEMINI_VOICE = {
  'ananya-deshmukh': 'Aoede',
  'rajesh-kulkarni': 'Charon',
  'arjun-mehta': 'Puck',
  'kavya-nair': 'Kore',
  'vikram-rao': 'Orus',
  'meera-iyer': 'Leda',
  'rohan-verma': 'Fenrir',
  'priya-sharma': 'Zephyr',
  'neha-kapoor': 'Autonoe',
  'siddharth-joshi': 'Enceladus',
  'divya-menon': 'Callirrhoe',
  'shreya-bhatt': 'Laomedeia',
  'kabir-malhotra': 'Iapetus',
  'aditya-varma': 'Umbriel',
  'sunita-desai': 'Sulafat',
  'radhika-sen': 'Vindemiatrix',
  'nikhil-chawla': 'Achird',
  'pooja-agarwal': 'Pulcherrima',
  'sanjay-nambiar': 'Rasalgethi',
  'manish-tiwari': 'Schedar',
  'alex-morgan': 'Alnilam',
  alex: 'Alnilam',
  'sophia-bennett': 'Despina',
  sophia: 'Despina',
  aarav: 'Puck',
  anaya: 'Aoede',
};

const normalizeVoiceAgentId = (voiceAgentId = 'ananya-deshmukh') => {
  const id = String(voiceAgentId || 'ananya-deshmukh').trim().toLowerCase();
  if (id === 'ananya') return 'ananya-deshmukh';
  if (id === 'alex' || id === 'marcus' || id === 'marcus-tech') return 'rajesh-kulkarni';
  if (id === 'sophia' || id === 'sarah' || id === 'sarah-product') return 'ananya-deshmukh';
  return PERSONA_TO_GEMINI_VOICE[id] ? id : 'ananya-deshmukh';
};

const MAX_SESSION_HISTORY = 16;

const WELCOME_MESSAGE_REGEX = /^(?:Hello\. I am \*\*Skillio\*\*|New session started\. Ask Skillio|👋 Hello)/i;
const DEVANAGARI_SCRIPT_REGEX = /[\u0900-\u097F]/;
const MARATHI_KEYWORD_REGEX = /(?:कसे|आहेस|काय|सांगा|समजून|करा|आहे|नाही|झाले|मराठी|मी|तुम्ही|बोला|ऐकत)/;
const EXPLICIT_HINDI_REGEX = /\b(?:in|to)\s+hindi\b|\bhindi\s+me(?:in)?\b/i;
const EXPLICIT_MARATHI_REGEX = /\b(?:in|to)\s+marathi\b|\bmarathi\s+(?:madhe|me|mein)\b/i;
const EXPLICIT_ENGLISH_REGEX = /\b(?:in|to)\s+english\b|\benglish\s+me(?:in)?\b/i;
const LANGUAGE_MENU_REGEX = /\b(?:english|hindi|marathi)\s*,\s*(?:hindi|marathi|english)\b/i;
const CORE_HINGLISH_REGEX = /\b(kya|kaise|kyun|kyunki|batao|bataiye|samjhao|samajh|karo|karna|karenge|hoga|hota|hain|hoon|bhai|kijiye|pehle|dusra|aasan|bhasha|mein|chahiye|nahi|nhi|haan|bolo|accha|achha|theek|thik|bilkul|phir|abhi|matlab|raha|rahi|sakta|sakti|suno)\b/i;
const SECONDARY_HINGLISH_REGEX = /\b(hai|mera|meri|tum|aap|apna)\b/i;

/**
 * Infer conversation language ('english' | 'hindi' | 'marathi') from a single utterance/message.
 * Returns `fallbackLanguage` when the text is empty, a UI welcome banner, or an ambiguous 1-2 word reply.
 */
export const detectVoiceConversationLanguage = (text, fallbackLanguage = null) => {
  if (!text || typeof text !== 'string') return fallbackLanguage;
  const trimmed = text.trim();
  if (!trimmed || WELCOME_MESSAGE_REGEX.test(trimmed)) return fallbackLanguage;

  const prose = trimmed
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]+`/g, ' ')
    .trim();
  if (!prose) return fallbackLanguage;

  if (DEVANAGARI_SCRIPT_REGEX.test(prose)) {
    return MARATHI_KEYWORD_REGEX.test(prose) ? 'marathi' : 'hindi';
  }
  if (!LANGUAGE_MENU_REGEX.test(prose)) {
    if (EXPLICIT_MARATHI_REGEX.test(prose)) return 'marathi';
    if (EXPLICIT_HINDI_REGEX.test(prose)) return 'hindi';
    if (EXPLICIT_ENGLISH_REGEX.test(prose)) return 'english';
  }

  if (CORE_HINGLISH_REGEX.test(prose)) {
    return 'hindi';
  }
  const secondaryMatches = prose.match(new RegExp(SECONDARY_HINGLISH_REGEX.source, 'gi')) || [];
  if (secondaryMatches.length >= 2) {
    return 'hindi';
  }

  const asciiWords = prose.match(/[a-zA-Z]{2,}/g) || [];
  if (asciiWords.length >= 3) {
    return 'english';
  }
  return fallbackLanguage;
};

/**
 * Scan recent conversation history newest-first to determine the active conversation language.
 */
export const resolveVoiceHistoryLanguage = (history = [], fallbackLanguage = 'english') => {
  if (!Array.isArray(history) || history.length === 0) return fallbackLanguage;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const entry = history[i];
    if (!entry || !entry.content || String(entry.id || '').startsWith('welcome_')) {
      continue;
    }
    const detected = detectVoiceConversationLanguage(entry.content, null);
    if (detected) return detected;
  }
  return fallbackLanguage;
};

export const getSilenceReminderPhrase = ({ language = 'english', voiceAgentId = 'aarav' } = {}) => {
  const normalizedLang = String(language || 'english').toLowerCase();
  const normalizedVoice = normalizeVoiceAgentId(voiceAgentId);

  if (normalizedLang === 'marathi') {
    return 'हो, बोला। मी ऐकत आहे.';
  }
  if (normalizedLang === 'hindi' || normalizedLang === 'hinglish') {
    return normalizedVoice === 'anaya'
      ? 'हाँ, बोलो। मैं सुन रही हूँ।'
      : 'हाँ, बोलो। मैं सुन रहा हूँ।';
  }
  return "Hey, I'm still here, take your time.";
};

export const buildSilenceReminderInstruction = ({ language = 'english', voiceAgentId = 'aarav' } = {}) => {
  const phrase = getSilenceReminderPhrase({ language, voiceAgentId });
  const targetLang = language === 'hindi' || language === 'hinglish'
    ? 'Hindi'
    : language === 'marathi'
      ? 'Marathi'
      : 'English';

  return `[SILENCE REMINDER] The student has paused silently for 20 seconds. Speak ONLY this short, warm greeting check-in aloud once in ${targetLang}: "${phrase}" Do not repeat previous answers, do not add extra words, and wait silently for the student.`;
};

/**
 * SkillVerse AI — Official Google Gemini Live Bidirectional Session Relay
 *
 * Bridges browser clients to Google Gemini Multimodal Live API (`BidiGenerateContent`)
 * over a short-lived HMAC-authenticated WebSocket relay so API keys never leave the backend.
 * Supports continuous PCM16@16kHz input streaming, automatic server VAD turn detection,
 * 24kHz PCM native audio output, instant barge-in interruption, session renewal, and cleanup.
 */
export class GeminiLiveSessionService {
  constructor(options = {}) {
    this.wss = null;
    this.upstreamWsEndpoint = options.upstreamWsEndpoint || GEMINI_LIVE_WS_ENDPOINT;
    this.createUpstreamWebSocket =
      typeof options.createUpstreamWebSocket === 'function' ? options.createUpstreamWebSocket : null;
    // Per-boot CSPRNG signing key unless VOICE_SESSION_SECRET is explicitly supplied
    this.signingSecret =
      env.VOICE_SESSION_SECRET && env.VOICE_SESSION_SECRET.trim().length >= 16
        ? env.VOICE_SESSION_SECRET.trim()
        : crypto.randomBytes(32).toString('hex');
    this.activeSessions = new Map();
    this.pendingSessionMemories = new Map();
  }

  hasGeminiKey() {
    return Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim());
  }

  getAllowedOrigins() {
    return [env.CLIENT_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'];
  }

  isOriginAllowed(origin) {
    if (!origin) return true;
    try {
      const parsed = new URL(origin);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return true;
      }
      return this.getAllowedOrigins().includes(origin);
    } catch {
      return false;
    }
  }

  signPayload(payloadObj) {
    const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.signingSecret)
      .update(payloadB64)
      .digest('base64url');
    return `${payloadB64}.${sig}`;
  }

  /**
   * Issue a short-lived signed session ticket without exposing Google API credentials.
   */
  createSessionTicket({ userId = 'guest', origin = '', modelPreference = 'auto', userMemories = [] } = {}) {
    if (!this.hasGeminiKey()) {
      const err = new Error('Google Gemini API key is not configured on the server.');
      err.code = 'GEMINI_KEY_MISSING';
      err.status = 503;
      throw err;
    }

    const now = Date.now();
    const ttlMs = env.VOICE_SESSION_TTL_MS || 900000;
    const exp = now + ttlMs;
    const sessionId = `vs_${crypto.randomUUID()}`;

    if (Array.isArray(userMemories) && userMemories.length > 0) {
      this.pendingSessionMemories.set(sessionId, userMemories);
    }

    const token = this.signPayload({
      sid: sessionId,
      uid: String(userId || 'guest').slice(0, 128),
      orig: origin ? String(origin).slice(0, 128) : '',
      iat: now,
      exp,
    });

    return {
      sessionId,
      token,
      expiresAt: new Date(exp).toISOString(),
      expiresAtMs: exp,
      ttlMs,
      wsPath: '/api/v1/voice/live',
      model: env.GEMINI_LIVE_MODEL,
      provider: 'gemini-live',
      modelPreference,
      inputSampleRate: 16000,
      outputSampleRate: 24000,
    };
  }

  /**
   * Validate signed short-lived token using constant-time HMAC comparison.
   */
  verifySessionTicket(token, { allowGraceMs = 0 } = {}) {
    if (!token || typeof token !== 'string' || !token.includes('.')) {
      return { valid: false, code: 'UNAUTHORIZED', reason: 'Missing or malformed session token.' };
    }

    const parts = token.split('.');
    if (parts.length !== 2) {
      return { valid: false, code: 'UNAUTHORIZED', reason: 'Invalid session token format.' };
    }

    const [payloadB64, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.signingSecret)
      .update(payloadB64)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false, code: 'UNAUTHORIZED', reason: 'Invalid session token signature.' };
    }

    let payload;
    try {
      payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    } catch {
      return { valid: false, code: 'UNAUTHORIZED', reason: 'Corrupted session token payload.' };
    }

    if (!payload?.sid || typeof payload.exp !== 'number') {
      return { valid: false, code: 'UNAUTHORIZED', reason: 'Incomplete session claims.' };
    }

    if (Date.now() > payload.exp + allowGraceMs) {
      return { valid: false, code: 'SESSION_EXPIRED', reason: 'Voice session expired. Please reconnect.' };
    }

    return { valid: true, payload };
  }

  /**
   * Renew an active or recently expiring session ticket seamlessly.
   */
  renewSessionTicket(existingToken, { userId = null, origin = '' } = {}) {
    const check = this.verifySessionTicket(existingToken, { allowGraceMs: 60000 });
    if (!check.valid) {
      const err = new Error(check.reason);
      err.code = check.code;
      err.status = 401;
      throw err;
    }

    if (!this.hasGeminiKey()) {
      const err = new Error('Google Gemini API key is not configured on the server.');
      err.code = 'GEMINI_KEY_MISSING';
      err.status = 503;
      throw err;
    }

    const now = Date.now();
    const ttlMs = env.VOICE_SESSION_TTL_MS || 900000;
    const exp = now + ttlMs;

    const refreshed = this.signPayload({
      sid: check.payload.sid,
      uid: String(userId || check.payload.uid || 'guest').slice(0, 128),
      orig: origin ? String(origin).slice(0, 128) : check.payload.orig || '',
      iat: now,
      exp,
    });

    // Update expiration timer if session is currently live
    const liveEntry = this.activeSessions.get(check.payload.sid);
    if (liveEntry) {
      liveEntry.refreshExpiry(exp);
    }

    return {
      sessionId: check.payload.sid,
      token: refreshed,
      expiresAt: new Date(exp).toISOString(),
      expiresAtMs: exp,
      ttlMs,
    };
  }

  buildSystemInstruction(sessionState) {
    // Dedicated Mock Interview Persistent System Instruction (strictly isolated per session & user)
    if (sessionState.interviewContext && typeof sessionState.interviewContext === 'object') {
      const ctx = sessionState.interviewContext;
      let prompt = buildPersistentSystemInstruction({
        interviewId: ctx.interviewId || sessionState.sessionId,
        studentId: sessionState.userId || ctx.studentId || 'guest',
        personaName: ctx.personaName || ctx.interviewerName || 'AI Interviewer',
        roleName: ctx.roleName || ctx.role || 'Software Engineer',
        track: ctx.track || '',
        skills: ctx.skills || [],
        subject: ctx.subject || '',
        hrRounds: ctx.hrRounds || [],
        interviewType: ctx.interviewType || 'Technical',
        difficulty: ctx.difficulty || 'Medium',
        language: ctx.language || 'English',
        duration: ctx.duration || 30,
        questionSource: ctx.questionSource || 'question-bank',
        adaptiveFollowUps: ctx.adaptiveFollowUps !== false,
        resumeText: ctx.resumeText || '',
      });

      if (ctx.introDelivered) {
        prompt += `\n\n[RECONNECTION STATE]: Your initial greeting has ALREADY been delivered. Do NOT introduce yourself again.`;
      }
      if (ctx.currentQuestion) {
        prompt += `\n[CURRENT ACTIVE QUESTION]: "${String(ctx.currentQuestion).slice(0, 400)}"`;
      }
      if (Array.isArray(ctx.completedQuestions) && ctx.completedQuestions.length > 0) {
        prompt += `\n[COMPLETED QUESTIONS (DO NOT REPEAT)]: ${ctx.completedQuestions.slice(-12).map((q, i) => `${i + 1}. ${String(q).slice(0, 120)}`).join(' | ')}`;
      }
      if (Array.isArray(sessionState.history) && sessionState.history.length > 0) {
        const turns = sessionState.history
          .slice(-8)
          .map((m) => `${m.role === 'assistant' ? ctx.personaName || 'Interviewer' : 'Candidate'}: ${String(m.content || '').replace(/\s+/g, ' ').trim().slice(0, 220)}`);
        if (turns.length > 0) {
          prompt += `\n[SESSION CONVERSATION MEMORY]:\n${turns.join('\n')}`;
        }
      }
      return prompt;
    }

    let prompt = buildVoiceSystemPrompt(sessionState.voiceAgentId || 'aarav');

    if (sessionState.activeContext && typeof sessionState.activeContext === 'object') {
      const ctxParts = [
        sessionState.activeContext.title && `Screen: ${sessionState.activeContext.title}`,
        sessionState.activeContext.topic && `Topic: ${sessionState.activeContext.topic}`,
        sessionState.activeContext.question && `Visible Question: ${sessionState.activeContext.question}`,
      ].filter(Boolean);

      if (ctxParts.length > 0) {
        prompt += `\n\n[ACTIVE STUDY SCREEN CONTEXT (refer only if relevant to what the user asks):\n${ctxParts.join('\n')}\n]`;
      }
    }

    if (Array.isArray(sessionState.history) && sessionState.history.length > 0) {
      const sanitizedTurns = sessionState.history
        .filter((m) => m && m.content && !String(m.id || '').startsWith('welcome_'))
        .slice(-10)
        .map((m) => {
          const speaker = m.role === 'assistant' ? 'Skillio' : 'User';
          const cleanText = String(m.content)
            .replace(/```[\s\S]*?```/g, '[Code snippet discussed]')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 280);
          return `${speaker}: ${cleanText}`;
        });

      if (sanitizedTurns.length > 0) {
        prompt += `\n\n[ACTIVE SESSION CONVERSATION MEMORY (continue naturally from this context without repeating earlier explanations):\n${sanitizedTurns.join('\n')}\n]`;
      }
    }

    if (Array.isArray(sessionState.userMemories) && sessionState.userMemories.length > 0) {
      const memLines = sessionState.userMemories.slice(0, 4).map((m) => `- ${m.content}`);
      prompt += `\n\n[USER PERSISTENT MEMORY (30-day retention, apply naturally):\n${memLines.join('\n')}\n]`;
    }

    return prompt;
  }

  buildSetupPayload(sessionState) {
    const modelName = env.GEMINI_LIVE_MODEL || 'gemini-2.5-flash-native-audio-latest';
    const voiceId = normalizeVoiceAgentId(sessionState.voiceAgentId);
    const configuredVoice =
      PERSONA_TO_GEMINI_VOICE[voiceId] || env.GEMINI_LIVE_VOICE || 'Puck';

    return {
      setup: {
        model: modelName.startsWith('models/') ? modelName : `models/${modelName}`,
        generationConfig: {
          responseModalities: ['AUDIO'],
          thinkingConfig: { thinkingBudget: 0 },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: configuredVoice,
              },
            },
          },
        },
        systemInstruction: {
          parts: [{ text: this.buildSystemInstruction(sessionState) }],
        },
        realtimeInputConfig: {
          automaticActivityDetection: {
            disabled: false,
            startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
            endOfSpeechSensitivity: 'END_SENSITIVITY_LOW',
            prefixPaddingMs: 120,
            silenceDurationMs: 750,
          },
          activityHandling: 'START_OF_ACTIVITY_INTERRUPTS',
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
    };
  }

  attach(httpServer) {
    this.wss = httpServer
      ? new WebSocketServer({
          server: httpServer,
          path: '/api/v1/voice/live',
        })
      : new WebSocketServer({ noServer: true });

    logger.info(
      { model: env.GEMINI_LIVE_MODEL },
      '[GeminiLive] WebSocket Relay attached at /api/v1/voice/live'
    );

    this.wss.on('connection', (clientWs, req) => {
      const origin = req.headers.origin || '';
      if (!this.isOriginAllowed(origin)) {
        try {
          clientWs.send(
            JSON.stringify({ type: 'error', code: 'FORBIDDEN_ORIGIN', message: 'Untrusted origin.' })
          );
        } catch { }
        clientWs.close(4403, 'Forbidden origin');
        return;
      }

      if (!this.hasGeminiKey()) {
        try {
          clientWs.send(
            JSON.stringify({
              type: 'error',
              code: 'GEMINI_KEY_MISSING',
              message: 'Gemini Live API key is not configured on the server.',
            })
          );
        } catch { }
        clientWs.close(4503, 'Missing Gemini API key');
        return;
      }

      let token = '';
      try {
        const parsedUrl = new URL(req.url || '/', 'http://localhost');
        token = parsedUrl.searchParams.get('token') || '';
      } catch { }

      if (!token && req.headers.authorization?.startsWith('Bearer ')) {
        token = req.headers.authorization.slice(7).trim();
      }

      const authResult = this.verifySessionTicket(token);
      if (!authResult.valid) {
        try {
          clientWs.send(
            JSON.stringify({
              type: 'error',
              code: authResult.code,
              message: authResult.reason,
            })
          );
        } catch { }
        clientWs.close(4401, authResult.code);
        return;
      }

      const { sid, uid, exp } = authResult.payload;
      logger.info({ sid, uid, remoteAddress: req.socket.remoteAddress }, '[GeminiLive] Authenticated voice client connected');

      const sessionState = {
        sessionId: sid,
        userId: uid,
        exp,
        voiceAgentId: 'aarav',
        userMemories: this.pendingSessionMemories.get(sid) || [],
        history: [],
        activeContext: null,
        interviewContext: null,
        currentLanguage: 'english',
        lastClientAudioAt: 0,
        isSilenceReminderTurn: false,
        suppressSilenceReminderOutput: false,
        upstreamWs: null,
        upstreamReady: false,
        queuedUpstreamFrames: [],
        pendingInputText: '',
        finalizedUserTextForTurn: '',
        userTranscriptFinalizedForTurn: false,
        pendingOutputText: '',
        turnStartedAt: 0,
        eosTimestamp: 0,
        firstAudioSentForTurn: false,
        suppressStaleOutput: false,
        suppressSafetyTimer: null,
        reconnectAttempts: 0,
        isClosing: false,
        isRotating: false,
      };

      const clearSuppressTimer = () => {
        if (sessionState.suppressSafetyTimer) {
          clearTimeout(sessionState.suppressSafetyTimer);
          sessionState.suppressSafetyTimer = null;
        }
      };

      const finalizeUserTranscriptOnce = () => {
        const text = (sessionState.pendingInputText || '').trim();
        if (!sessionState.userTranscriptFinalizedForTurn && text) {
          sessionState.userTranscriptFinalizedForTurn = true;
          sessionState.finalizedUserTextForTurn = text;
          sessionState.pendingInputText = '';
          sendToClient({
            type: 'user_transcript',
            text,
            isFinal: true,
          });
          // Shared platform tool execution for live voice commands
          const detectedCmd = detectPlatformCommand(text, sessionState.activeContext || null);
          if (detectedCmd) {
            runPlatformTool({
              toolName: detectedCmd.toolName,
              args: detectedCmd.args,
              identity: {
                uid: sessionState.uid || 'guest_local',
                role: sessionState.role || 'student',
                isAuthenticated: Boolean(sessionState.uid),
              },
              activeContext: sessionState.activeContext || null,
            })
              .then((outcome) => {
                if (outcome?.clientActions?.length || outcome?.pendingAction) {
                  sendToClient({
                    type: 'platform_action',
                    actions: outcome.clientActions || [],
                    pendingAction: outcome.pendingAction || null,
                  });
                }
              })
              .catch((err) => {
                logger.warn({ err: err.message }, '[GeminiLive] Voice tool execution failed');
              });
          }
        }
      };

      const sendToClient = (obj) => {
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify(obj));
        }
      };

      let expiryTimer = null;
      let expiryWarnTimer = null;

      const scheduleExpiryTimers = (nextExpMs) => {
        if (expiryTimer) clearTimeout(expiryTimer);
        if (expiryWarnTimer) clearTimeout(expiryWarnTimer);

        sessionState.exp = nextExpMs;
        const remaining = Math.max(0, nextExpMs - Date.now());

        if (remaining > 65000) {
          expiryWarnTimer = setTimeout(() => {
            sendToClient({
              type: 'session_expiring',
              expiresAt: new Date(sessionState.exp).toISOString(),
              remainingMs: Math.max(0, sessionState.exp - Date.now()),
            });
          }, remaining - 60000);
        }

        expiryTimer = setTimeout(() => {
          logger.info({ sid }, '[GeminiLive] Session ticket expired');
          sendToClient({
            type: 'session_expired',
            code: 'SESSION_EXPIRED',
            message: 'Voice session expired. Reconnecting...',
          });
          cleanupAll(4401, 'Session expired');
        }, remaining);
      };

      scheduleExpiryTimers(exp);

      // Register for ticket renewal updates
      this.activeSessions.set(sid, {
        refreshExpiry: (newExpMs) => {
          scheduleExpiryTimers(newExpMs);
          sendToClient({
            type: 'session_renewed',
            expiresAt: new Date(newExpMs).toISOString(),
          });
        },
      });

      const flushQueuedUpstreamFrames = () => {
        if (!sessionState.upstreamWs || sessionState.upstreamWs.readyState !== WebSocket.OPEN || !sessionState.upstreamReady) {
          return;
        }
        while (sessionState.queuedUpstreamFrames.length > 0) {
          const msg = sessionState.queuedUpstreamFrames.shift();
          try {
            sessionState.upstreamWs.send(JSON.stringify(msg));
          } catch {
            break;
          }
        }
      };

      const sendToUpstream = (payloadObj) => {
        if (sessionState.isClosing) return;
        if (
          sessionState.upstreamWs &&
          sessionState.upstreamWs.readyState === WebSocket.OPEN &&
          sessionState.upstreamReady
        ) {
          sessionState.upstreamWs.send(JSON.stringify(payloadObj));
        } else {
          // Cap buffer to avoid unbounded growth during brief handshake or rotation
          if (sessionState.queuedUpstreamFrames.length > 35) {
            sessionState.queuedUpstreamFrames.shift();
          }
          sessionState.queuedUpstreamFrames.push(payloadObj);
        }
      };

      const openUpstreamGemini = (isRotation = false) => {
        if (sessionState.isClosing) return;
        const previousWs = sessionState.upstreamWs;
        const upstreamUrl = `${this.upstreamWsEndpoint || GEMINI_LIVE_WS_ENDPOINT}?key=${env.GEMINI_API_KEY}`;
        const ws = this.createUpstreamWebSocket
          ? this.createUpstreamWebSocket(upstreamUrl)
          : new WebSocket(upstreamUrl);

        if (!isRotation) {
          sessionState.upstreamWs = ws;
          sessionState.upstreamReady = false;
        }

        ws.on('open', () => {
          if (sessionState.isClosing) {
            ws.close(1000);
            return;
          }
          ws.send(JSON.stringify(this.buildSetupPayload(sessionState)));
        });

        ws.on('message', (rawData) => {
          if (sessionState.isClosing) return;
          let msg;
          try {
            msg = JSON.parse(rawData.toString());
          } catch {
            return;
          }

          if (msg.setupComplete) {
            if (isRotation) {
              sessionState.upstreamWs = ws;
              sessionState.upstreamReady = true;
              sessionState.isRotating = false;
              if (previousWs && previousWs !== ws) {
                try {
                  previousWs.close(1000, 'Rotated session');
                } catch { }
              }
              sendToClient({
                type: 'session_renewed',
                reason: 'upstream_rotation',
                expiresAt: new Date(sessionState.exp).toISOString(),
              });
            } else {
              sessionState.upstreamReady = true;
              sessionState.reconnectAttempts = 0;
              sendToClient({
                type: 'gemini_live_ready',
                model: env.GEMINI_LIVE_MODEL,
                expiresAt: new Date(sessionState.exp).toISOString(),
                inputSampleRate: 16000,
                outputSampleRate: 24000,
              });
            }
            flushQueuedUpstreamFrames();
            return;
          }

          // Ignore non-active rotated-out socket messages
          if (ws !== sessionState.upstreamWs) return;

          if (msg.goAway) {
            logger.info({ sid, timeLeft: msg.goAway.timeLeft }, '[GeminiLive] Received goAway notice, rotating upstream session');
            if (!sessionState.isRotating) {
              sessionState.isRotating = true;
              openUpstreamGemini(true);
            }
            return;
          }

          const sc = msg.serverContent;
          if (!sc) return;

          // Live user input transcription
          if (sc.inputTranscription?.text) {
            if (sessionState.isSilenceReminderTurn) {
              sessionState.isSilenceReminderTurn = false;
              sessionState.suppressSilenceReminderOutput = true;
              sessionState.pendingOutputText = '';
              sessionState.firstAudioSentForTurn = false;
              clearSuppressTimer();
              sessionState.suppressSafetyTimer = setTimeout(() => {
                sessionState.suppressSilenceReminderOutput = false;
              }, 1200);
            }
            if (sessionState.userTranscriptFinalizedForTurn) {
              sessionState.pendingInputText = '';
              sessionState.finalizedUserTextForTurn = '';
              sessionState.userTranscriptFinalizedForTurn = false;
            }
            const delta = sc.inputTranscription.text;
            sessionState.pendingInputText = (sessionState.pendingInputText + delta).replace(/\s+/g, ' ');
            sessionState.currentLanguage = detectVoiceConversationLanguage(
              sessionState.pendingInputText,
              sessionState.currentLanguage
            );
            if (!sessionState.turnStartedAt) {
              sessionState.turnStartedAt = Date.now();
            }
            sendToClient({
              type: 'user_transcript',
              text: sessionState.pendingInputText.trim(),
              delta,
              isFinal: false,
            });
          }

          // Barge-in detected natively by Gemini Live VAD
          if (sc.interrupted) {
            if (sessionState.suppressSilenceReminderOutput) {
              clearSuppressTimer();
              sessionState.suppressSilenceReminderOutput = false;
              sessionState.isSilenceReminderTurn = false;
              sessionState.pendingOutputText = '';
              sessionState.firstAudioSentForTurn = false;
              return;
            }

            if (sessionState.isSilenceReminderTurn) {
              clearSuppressTimer();
              sessionState.isSilenceReminderTurn = false;
              sessionState.suppressStaleOutput = false;
              sessionState.pendingOutputText = '';
              sessionState.firstAudioSentForTurn = false;
              sendToClient({ type: 'interrupted', isSilenceReminder: true });
              return;
            }

            clearSuppressTimer();
            sessionState.suppressStaleOutput = false;
            const partialUser = (sessionState.finalizedUserTextForTurn || sessionState.pendingInputText || '').trim();
            const partialAi = sessionState.pendingOutputText.trim();
            if (partialAi) {
              if (partialUser) {
                sessionState.history.push({ role: 'user', content: partialUser });
              }
              sessionState.history.push({ role: 'assistant', content: `${partialAi} [interrupted]` });
              if (sessionState.history.length > MAX_SESSION_HISTORY) {
                sessionState.history = sessionState.history.slice(-MAX_SESSION_HISTORY);
              }
            }
            sessionState.pendingOutputText = '';
            sessionState.pendingInputText = '';
            sessionState.finalizedUserTextForTurn = '';
            sessionState.userTranscriptFinalizedForTurn = false;
            sessionState.firstAudioSentForTurn = false;
            sessionState.turnStartedAt = 0;
            sessionState.eosTimestamp = 0;
            sendToClient({ type: 'interrupted' });
            return;
          }

          // Drop audio/text from a canceled silence reminder without touching incoming user turns
          if (sessionState.suppressSilenceReminderOutput) {
            if (sc.turnComplete) {
              clearSuppressTimer();
              sessionState.suppressSilenceReminderOutput = false;
              sessionState.isSilenceReminderTurn = false;
              sessionState.pendingOutputText = '';
              sessionState.firstAudioSentForTurn = false;
            }
            return;
          }

          // Ignore trailing stale audio/text chunks belonging to an already client-interrupted turn
          if (sessionState.suppressStaleOutput) {
            if (sc.turnComplete) {
              clearSuppressTimer();
              sessionState.suppressStaleOutput = false;
              sessionState.pendingOutputText = '';
              sessionState.firstAudioSentForTurn = false;
              sessionState.eosTimestamp = 0;
              sessionState.turnStartedAt = 0;
            }
            return;
          }

          // Live assistant spoken transcription (suppressed completely during silence reminder turns)
          if (sc.outputTranscription?.text) {
            if (!sessionState.isSilenceReminderTurn) {
              const delta = sc.outputTranscription.text;
              if (!sessionState.firstAudioSentForTurn) {
                finalizeUserTranscriptOnce();
              }
              sessionState.pendingOutputText += delta;
              sessionState.currentLanguage = detectVoiceConversationLanguage(
                sessionState.pendingOutputText,
                sessionState.currentLanguage
              );
              sendToClient({
                type: 'ai_transcript',
                text: sessionState.pendingOutputText.trim(),
                delta,
                isFinal: false,
              });
            }
          }

          // Native 24kHz PCM audio parts (strictly filter out internal model thought parts)
          if (Array.isArray(sc.modelTurn?.parts)) {
            for (const part of sc.modelTurn.parts) {
              if (part?.thought) continue;
              if (part?.inlineData?.mimeType?.startsWith('audio/pcm') && part.inlineData.data) {
                if (sessionState.isSilenceReminderTurn) {
                  if (!sessionState.firstAudioSentForTurn) {
                    sessionState.firstAudioSentForTurn = true;
                  }
                  sendToClient({
                    type: 'ai_audio',
                    data: part.inlineData.data,
                    mimeType: part.inlineData.mimeType,
                    sampleRate: 24000,
                    isSilenceReminder: true,
                  });
                  continue;
                }

                if (!sessionState.firstAudioSentForTurn) {
                  sessionState.firstAudioSentForTurn = true;
                  finalizeUserTranscriptOnce();
                  const refStart = sessionState.eosTimestamp || sessionState.turnStartedAt;
                  if (refStart) {
                    sendToClient({
                      type: 'diagnostic',
                      metric: 'TTFA',
                      ms: Math.max(0, Date.now() - refStart),
                    });
                  }
                }
                sendToClient({
                  type: 'ai_audio',
                  data: part.inlineData.data,
                  mimeType: part.inlineData.mimeType,
                  sampleRate: 24000,
                });
              }
            }
          }

          if (sc.turnComplete) {
            if (sessionState.isSilenceReminderTurn) {
              sessionState.isSilenceReminderTurn = false;
              sessionState.pendingOutputText = '';
              sessionState.firstAudioSentForTurn = false;
              sessionState.turnStartedAt = 0;
              sessionState.eosTimestamp = 0;

              sendToClient({
                type: 'ai_turn_complete',
                userText: '',
                fullText: '',
                isSilenceReminder: true,
                model: env.GEMINI_LIVE_MODEL,
              });
              return;
            }

            finalizeUserTranscriptOnce();
            const finalUser = (sessionState.finalizedUserTextForTurn || sessionState.pendingInputText || '').trim();
            const finalAi = sessionState.pendingOutputText.trim();

            if (finalUser) {
              sessionState.history.push({ role: 'user', content: finalUser });
            }
            if (finalAi) {
              sessionState.history.push({ role: 'assistant', content: finalAi });
            }
            if (sessionState.history.length > MAX_SESSION_HISTORY) {
              sessionState.history = sessionState.history.slice(-MAX_SESSION_HISTORY);
            }
            sessionState.currentLanguage = resolveVoiceHistoryLanguage(
              sessionState.history,
              sessionState.currentLanguage
            );

            sendToClient({
              type: 'ai_turn_complete',
              userText: finalUser,
              fullText: finalAi,
              model: env.GEMINI_LIVE_MODEL,
            });

            sessionState.pendingInputText = '';
            sessionState.finalizedUserTextForTurn = '';
            sessionState.userTranscriptFinalizedForTurn = false;
            sessionState.pendingOutputText = '';
            sessionState.firstAudioSentForTurn = false;
            sessionState.turnStartedAt = 0;
            sessionState.eosTimestamp = 0;
          }
        });

        ws.on('error', (err) => {
          logger.warn({ sid, err: err.message }, '[GeminiLive] Upstream Gemini socket error');
          if (!isRotation && !sessionState.isClosing && ws === sessionState.upstreamWs) {
            sessionState.upstreamReady = false;
            sendToClient({
              type: 'error',
              code: 'UPSTREAM_ERROR',
              message: 'Voice stream connection encountered an error. Attempting recovery...',
            });
          }
        });

        ws.on('close', (code, reasonBuf) => {
          const reason = reasonBuf?.toString() || '';
          logger.info({ sid, code, reason }, '[GeminiLive] Upstream Gemini socket closed');
          if (isRotation && ws !== sessionState.upstreamWs) {
            sessionState.isRotating = false;
            return;
          }
          if (sessionState.isClosing || ws !== sessionState.upstreamWs) return;

          sessionState.upstreamReady = false;
          if (code === 1000) return;

          if (sessionState.reconnectAttempts < 2 && Date.now() < sessionState.exp) {
            sessionState.reconnectAttempts += 1;
            sendToClient({
              type: 'status',
              state: 'reconnecting',
              attempt: sessionState.reconnectAttempts,
            });
            setTimeout(() => {
              if (!sessionState.isClosing) {
                openUpstreamGemini(false);
              }
            }, 900 * sessionState.reconnectAttempts);
          } else {
            sendToClient({
              type: 'error',
              code: 'UPSTREAM_CLOSED',
              message: reason || 'Gemini Live connection closed. Please tap to reconnect.',
            });
          }
        });
      };

      // Client WebSocket Heartbeat
      clientWs.isAlive = true;
      clientWs.on('pong', () => {
        clientWs.isAlive = true;
      });
      const heartbeatInterval = setInterval(() => {
        if (clientWs.readyState !== WebSocket.OPEN) return;
        if (clientWs.isAlive === false) {
          clientWs.terminate();
          return;
        }
        clientWs.isAlive = false;
        try {
          clientWs.ping();
        } catch { }
      }, 25000);

      const cleanupAll = (closeCode = null, closeReason = '') => {
        if (sessionState.isClosing) return;
        sessionState.isClosing = true;
        this.activeSessions.delete(sid);
        clearInterval(heartbeatInterval);
        clearSuppressTimer();
        if (expiryTimer) clearTimeout(expiryTimer);
        if (expiryWarnTimer) clearTimeout(expiryWarnTimer);
        sessionState.queuedUpstreamFrames = [];

        if (sessionState.upstreamWs) {
          try {
            if (
              sessionState.upstreamWs.readyState === WebSocket.OPEN ||
              sessionState.upstreamWs.readyState === WebSocket.CONNECTING
            ) {
              sessionState.upstreamWs.close(1000, 'Client disconnected');
            }
          } catch { }
          sessionState.upstreamWs = null;
        }

        if (closeCode && clientWs.readyState === WebSocket.OPEN) {
          try {
            clientWs.close(closeCode, closeReason);
          } catch { }
        }
      };

      sendToClient({
        type: 'session_ready',
        sessionId: sid,
        expiresAt: new Date(sessionState.exp).toISOString(),
        message: 'Secure Gemini Live session authenticated.',
      });

      clientWs.on('message', (messageData) => {
        if (sessionState.isClosing) return;
        let payload;
        try {
          payload = JSON.parse(messageData.toString());
        } catch {
          return;
        }

        if (payload.type === 'init') {
          const nextVoiceId = normalizeVoiceAgentId(payload.voiceAgentId);
          const voiceChanged = nextVoiceId !== sessionState.voiceAgentId;
          sessionState.voiceAgentId = nextVoiceId;
          sessionState.history = Array.isArray(payload.history) ? payload.history.slice(-10) : [];
          sessionState.interviewContext =
            payload.interviewContext && typeof payload.interviewContext === 'object'
              ? { ...(sessionState.interviewContext || {}), ...payload.interviewContext }
              : sessionState.interviewContext;
          const lockedLang = sessionState.interviewContext?.language
            ? String(sessionState.interviewContext.language).toLowerCase()
            : null;
          sessionState.currentLanguage = lockedLang || resolveVoiceHistoryLanguage(sessionState.history, sessionState.currentLanguage || 'english');
          sessionState.activeContext = payload.activeContext || null;

          if (!sessionState.upstreamWs) {
            openUpstreamGemini(false);
          } else if (voiceChanged && !sessionState.isRotating) {
            sessionState.isRotating = true;
            openUpstreamGemini(true);
            sendToClient({
              type: 'init_ack',
              voiceAgentId: sessionState.voiceAgentId,
            });
          } else {
            sendToClient({
              type: 'init_ack',
              voiceAgentId: sessionState.voiceAgentId,
            });
          }
          return;
        }

        if (payload.type === 'set_voice' && payload.voiceAgentId) {
          const nextVoiceId = normalizeVoiceAgentId(payload.voiceAgentId);
          if (nextVoiceId !== sessionState.voiceAgentId && !sessionState.isRotating) {
            sessionState.voiceAgentId = nextVoiceId;
            clearSuppressTimer();
            sessionState.suppressStaleOutput = false;
            sessionState.isSilenceReminderTurn = false;
            sessionState.suppressSilenceReminderOutput = false;
            sessionState.pendingInputText = '';
            sessionState.finalizedUserTextForTurn = '';
            sessionState.userTranscriptFinalizedForTurn = false;
            sessionState.pendingOutputText = '';
            sessionState.firstAudioSentForTurn = false;
            sessionState.isRotating = true;
            openUpstreamGemini(true);
          }
          sendToClient({
            type: 'voice_updated',
            voiceAgentId: sessionState.voiceAgentId,
          });
          return;
        }

        // Continuous real-time 16kHz PCM audio streaming
        if (payload.type === 'pcm_audio' && payload.data) {
          sessionState.lastClientAudioAt = Date.now();
          if (!sessionState.turnStartedAt) {
            sessionState.turnStartedAt = sessionState.lastClientAudioAt;
          }
          sendToUpstream({
            realtimeInput: {
              audio: {
                mimeType: 'audio/pcm;rate=16000',
                data: payload.data,
              },
            },
          });
          return;
        }

        // Signal end of speech segment so Gemini Live commits VAD boundary immediately
        if (payload.type === 'audio_stream_end') {
          sessionState.eosTimestamp = Date.now();
          sendToUpstream({
            realtimeInput: {
              audioStreamEnd: true,
            },
          });
          return;
        }

        // Warm spoken greeting when a fresh voice session begins (without adding a fake user message)
        if (payload.type === 'greet') {
          clearSuppressTimer();
          sessionState.suppressStaleOutput = false;
          sessionState.isSilenceReminderTurn = false;
          sessionState.suppressSilenceReminderOutput = false;
          sessionState.pendingInputText = '';
          sessionState.finalizedUserTextForTurn = '';
          sessionState.userTranscriptFinalizedForTurn = false;
          sessionState.pendingOutputText = '';
          sessionState.firstAudioSentForTurn = false;
          sessionState.turnStartedAt = Date.now();
          sessionState.eosTimestamp = sessionState.turnStartedAt;

          sendToUpstream({
            clientContent: {
              turns: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: 'Greet the student warmly in one concise, friendly spoken sentence as Skillio and ask what they would like to learn or practice.',
                    },
                  ],
                },
              ],
              turnComplete: true,
            },
          });
          return;
        }

        // Gentle spoken-only reminder after 60s of continuous user silence while listening
        if (payload.type === 'silence_reminder') {
          const recentlyStreamingAudio =
            sessionState.lastClientAudioAt && Date.now() - sessionState.lastClientAudioAt < 2000;
          if (
            !sessionState.upstreamReady ||
            sessionState.isRotating ||
            sessionState.isSilenceReminderTurn ||
            sessionState.suppressStaleOutput ||
            sessionState.pendingInputText ||
            sessionState.pendingOutputText ||
            sessionState.firstAudioSentForTurn ||
            recentlyStreamingAudio
          ) {
            return;
          }

          clearSuppressTimer();
          sessionState.suppressStaleOutput = false;
          sessionState.suppressSilenceReminderOutput = false;
          sessionState.isSilenceReminderTurn = true;
          sessionState.pendingInputText = '';
          sessionState.finalizedUserTextForTurn = '';
          sessionState.userTranscriptFinalizedForTurn = false;
          sessionState.pendingOutputText = '';
          sessionState.firstAudioSentForTurn = false;
          sessionState.turnStartedAt = 0;
          sessionState.eosTimestamp = 0;

          const activeLanguage =
            payload.language ||
            sessionState.currentLanguage ||
            resolveVoiceHistoryLanguage(sessionState.history, 'english');

          sendToUpstream({
            clientContent: {
              turns: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: buildSilenceReminderInstruction({
                        language: activeLanguage,
                        voiceAgentId: sessionState.voiceAgentId,
                      }),
                    },
                  ],
                },
              ],
              turnComplete: true,
            },
          });
          return;
        }

        if (payload.type === 'cancel_silence_reminder') {
          if (sessionState.isSilenceReminderTurn) {
            sessionState.isSilenceReminderTurn = false;
            sessionState.suppressSilenceReminderOutput = true;
            sessionState.pendingOutputText = '';
            sessionState.firstAudioSentForTurn = false;
            clearSuppressTimer();
            sessionState.suppressSafetyTimer = setTimeout(() => {
              sessionState.suppressSilenceReminderOutput = false;
            }, 1500);
          }
          return;
        }

        // Programmatic text turn (used for initial context seeding / automated verification)
        if (payload.type === 'text_turn' && payload.text) {
          const clean = String(payload.text).trim();
          if (!clean) return;
          clearSuppressTimer();
          sessionState.suppressStaleOutput = false;
          sessionState.isSilenceReminderTurn = false;
          sessionState.suppressSilenceReminderOutput = false;
          sessionState.currentLanguage = detectVoiceConversationLanguage(clean, sessionState.currentLanguage);
          sessionState.pendingInputText = clean;
          sessionState.finalizedUserTextForTurn = clean;
          sessionState.userTranscriptFinalizedForTurn = false;
          sessionState.pendingOutputText = '';
          sessionState.firstAudioSentForTurn = false;
          sessionState.turnStartedAt = Date.now();
          sessionState.eosTimestamp = sessionState.turnStartedAt;

          sendToUpstream({
            clientContent: {
              turns: [{ role: 'user', parts: [{ text: clean }] }],
              turnComplete: true,
            },
          });
          return;
        }

        if (payload.type === 'interrupt') {
          clearSuppressTimer();
          sessionState.suppressStaleOutput = true;
          sessionState.isSilenceReminderTurn = false;
          sessionState.suppressSilenceReminderOutput = false;
          sessionState.suppressSafetyTimer = setTimeout(() => {
            sessionState.suppressStaleOutput = false;
          }, 950);
          sessionState.pendingOutputText = '';
          sessionState.pendingInputText = '';
          sessionState.finalizedUserTextForTurn = '';
          sessionState.userTranscriptFinalizedForTurn = false;
          sessionState.firstAudioSentForTurn = false;
          sessionState.eosTimestamp = 0;
          sendToClient({ type: 'interrupted_ack' });
          return;
        }

        if (payload.type === 'ping') {
          sendToClient({ type: 'pong', ts: Date.now() });
        }
      });

      clientWs.on('close', () => {
        logger.info({ sid }, '[GeminiLive] Client closed live voice session');
        cleanupAll();
      });

      clientWs.on('error', (err) => {
        logger.warn({ sid, err: err.message }, '[GeminiLive] Client WS error');
        cleanupAll();
      });
    });
  }
}

export const geminiLiveSessionService = new GeminiLiveSessionService();
