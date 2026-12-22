import crypto from 'crypto';
import WebSocket, { WebSocketServer } from 'ws';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { buildVoiceSystemPrompt } from './aiPlacementAssistant.service.js';
import { buildPersistentSystemInstruction } from './aiInterview.service.js';
import {
  buildActionConfirmationPrompt,
  CLIENT_ACTION_TOOLS,
  detectPlatformCommand,
  requiresActionConfirmation,
  runPlatformTool,
  SKILLIO_GEMINI_FUNCTION_DECLARATIONS,
  screenEvidence,
} from './skillioPlatformTools.service.js';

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
    const configured = String(env.CLIENT_ORIGIN || '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    if (env.NODE_ENV !== 'production') {
      return [...new Set([...configured, 'http://localhost:5173', 'http://127.0.0.1:5173'])];
    }
    return [...new Set(configured)];
  }

  isOriginAllowed(origin) {
    if (!origin) return true;
    try {
      const parsed = new URL(origin);
      if (env.NODE_ENV !== 'production' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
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

    prompt += `\n\n[NATIVE TOOL & ACTION EXECUTION POLICY]:
You have native function-calling tools for SkillVerse AI UI actions (navigate_module, go_back, search_jobs, apply_job_filter, clear_filters, search_dsa_problems, select_template, click_visible_control, fill_form_field, open_dialog, scroll_page, minimize_assistant, read_screen_data, get_page_context, execute_multi_step, read_dsa_progress, read_aptitude_analytics, read_interview_history, read_placement_preparation, read_career_analytics, read_application_tracker, research_company_profile, prepare_resume_preview, prepare_roadmap_task).
- Whenever the user asks to open a page, click a visible button, go back, search jobs, apply/clear filters, select a template, scroll, minimize, read the screen, or run multi-step commands, call the matching tool immediately.
- MANDATORY PERMISSION POLICY: Before ANY application action (opening pages, navigation, clicking buttons, selecting templates, searching, filters, forms, editing, saving, downloading, deleting, minimizing, or multi-step workflows), tools return requiresUserConfirmation=true with a confirmationPrompt. Always ask that brief natural question and wait for user approval ("Yes", "Proceed", "Haan", "Kar do", "Go ahead") or cancellation ("No", "Cancel", "Nahi").
- Ordinary conversation and read-only informational tools (read_screen_data, get_page_context, get_module_capabilities, read_*) execute directly without confirmation.
- When the user approves a pending action, call confirm_pending_action immediately. When the user cancels, call cancel_pending_action immediately.
- NEVER claim an action succeeded before receiving verified=true in toolResponse; keep spoken confirmations to 1–2 natural sentences and never say "Sir", "Certainly", "Absolutely", "कार्य", "निष्पादन", or "सफलतापूर्वक".
- If a tool returns ok=false, explain the actual issue naturally and briefly.`;

    if (sessionState.activeContext && typeof sessionState.activeContext === 'object') {
      const ctxParts = [
        sessionState.activeContext.title && `Screen: ${sessionState.activeContext.title}`,
        screenEvidence(sessionState.activeContext),
        sessionState.activeContext.route && `Route: ${sessionState.activeContext.route}`,
        sessionState.activeContext.topic && `Topic: ${sessionState.activeContext.topic}`,
        sessionState.activeContext.question && `Visible Question: ${sessionState.activeContext.question}`,
        sessionState.activeContext.filters &&
          Object.keys(sessionState.activeContext.filters).length > 0 &&
          `Active Filters: ${JSON.stringify(sessionState.activeContext.filters)}`,
        Array.isArray(sessionState.activeContext.capabilities) &&
          sessionState.activeContext.capabilities.length > 0 &&
          `Available Actions Here: ${sessionState.activeContext.capabilities.join(', ')}`,
      ].filter(Boolean);

      if (ctxParts.length > 0) {
        prompt += `\n\n[ACTIVE SCREEN & PAGE CONTEXT (refer when relevant or when user asks where they are / what they can do):\n${ctxParts.join('\n')}\n]`;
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

    const setupPayload = {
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
            endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
            prefixPaddingMs: 80,
            silenceDurationMs: 280,
          },
          activityHandling: 'START_OF_ACTIVITY_INTERRUPTS',
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
    };

    // Attach native Gemini Live Function Calling declarations for Skillo assistant sessions
    if (!sessionState.interviewContext) {
      setupPayload.setup.tools = [
        {
          functionDeclarations: SKILLIO_GEMINI_FUNCTION_DECLARATIONS,
        },
      ];
    }

    return setupPayload;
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
        handledToolCallIds: new Set(),
        pendingToolVerifications: new Map(),
        pendingScreenSnapshots: new Map(),
        pendingConfirmationAction: null,
        executedToolForTurn: false,
      };

      const requestFullScreenSnapshot = (timeoutMs = 250) => {
        if (clientWs.readyState !== WebSocket.OPEN) {
          return Promise.resolve(sessionState.activeContext || null);
        }
        const requestId = `snap_${crypto.randomUUID()}`;
        return new Promise((resolve) => {
          const timer = setTimeout(() => {
            sessionState.pendingScreenSnapshots.delete(requestId);
            resolve(sessionState.activeContext || null);
          }, timeoutMs);
          sessionState.pendingScreenSnapshots.set(requestId, { resolve, timer });
          sendToClient({ type: 'request_screen_snapshot', requestId });
        });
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
          // Transcript confirmation & platform tool fallback (skipped if native toolCall already ran this turn)
          if (!sessionState.executedToolForTurn && sessionState.pendingConfirmationAction) {
            const p = sessionState.pendingConfirmationAction;
            if (Date.now() > p.expiresAt) {
              sessionState.pendingConfirmationAction = null;
              sendToClient({ type: 'pending_confirmation_cancelled', reason: 'expired' });
            } else if (/^(?:yes|yeah|yep|yup|ok|okay|sure|proceed|confirm|go ahead|do it|haan|ha|haa|karo|theek hai|chalo)\b/i.test(text)) {
              sessionState.executedToolForTurn = true;
              sessionState.pendingConfirmationAction = null;
              sendToClient({
                type: 'platform_action',
                toolCallId: p.callId,
                toolName: p.toolName,
                args: p.args,
                actions: p.actions,
              });
              return;
            } else if (/^(?:no|nope|cancel|stop|abort|nahi|naa|mat karo|ruko)\b/i.test(text)) {
              sessionState.executedToolForTurn = true;
              sessionState.pendingConfirmationAction = null;
              sendToClient({ type: 'pending_confirmation_cancelled', reason: 'user_cancelled' });
              return;
            }
          }

          const detectedCmd = !sessionState.executedToolForTurn
            ? detectPlatformCommand(text, sessionState.activeContext || null)
            : null;
          if (detectedCmd) {
            sessionState.executedToolForTurn = true;
            if (detectedCmd.toolName === 'go_back') sessionState.backRequested = true;
            runPlatformTool({
              toolName: detectedCmd.toolName,
              args: detectedCmd.args,
              identity: {
                uid: sessionState.userId || sessionState.uid || 'guest_local',
                role: sessionState.role || 'student',
                isAuthenticated: Boolean(sessionState.userId || sessionState.uid),
              },
              activeContext: sessionState.activeContext || null,
            })
              .then((outcome) => {
                if (outcome?.ok && requiresActionConfirmation(detectedCmd.toolName, detectedCmd.args) && outcome?.clientActions?.length) {
                  const confirmationPrompt = buildActionConfirmationPrompt(
                    detectedCmd.toolName,
                    detectedCmd.args,
                    outcome,
                    sessionState.currentLanguage || 'english'
                  );
                  sessionState.pendingConfirmationAction = {
                    callId: `txt_${Date.now()}`,
                    toolName: detectedCmd.toolName,
                    args: detectedCmd.args,
                    actions: outcome.clientActions,
                    confirmationPrompt,
                    expiresAt: Date.now() + 45000,
                  };
                  sendToClient({
                    type: 'pending_confirmation',
                    toolCallId: sessionState.pendingConfirmationAction.callId,
                    toolName: detectedCmd.toolName,
                    confirmationPrompt,
                    actions: outcome.clientActions,
                  });
                } else if (outcome?.clientActions?.length || outcome?.pendingAction) {
                  sendToClient({
                    type: 'platform_action',
                    toolName: detectedCmd.toolName,
                    args: detectedCmd.args,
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

          // Native Gemini Live Function Calling handler
          if (Array.isArray(msg.toolCall?.functionCalls) && msg.toolCall.functionCalls.length > 0) {
            const functionCalls = msg.toolCall.functionCalls;
            sessionState.executedToolForTurn = true;
            Promise.all(
              functionCalls.map(async (call) => {
                const callId = call?.id || `${call?.name || 'tool'}_${Date.now()}`;
                const toolName = String(call?.name || '').trim();
                const args = call?.args && typeof call.args === 'object' ? call.args : {};

                if (toolName === 'go_back') {
                  if (sessionState.backRequested) {
                    return { id: callId, name: toolName, response: { deduplicated: true, result: 'Back already requested this turn. Check the current page before responding.' } };
                  }
                  sessionState.backRequested = true;
                }

                if (sessionState.handledToolCallIds.has(callId)) {
                  return {
                    id: callId,
                    name: toolName,
                    response: { ok: true, deduplicated: true, result: 'Already executed.' },
                  };
                }
                sessionState.handledToolCallIds.add(callId);
                if (sessionState.handledToolCallIds.size > 200) {
                  const first = sessionState.handledToolCallIds.values().next().value;
                  sessionState.handledToolCallIds.delete(first);
                }

                try {
                  // Handle JARVIS confirmation / cancellation calls first
                  if (toolName === 'cancel_pending_action') {
                    sessionState.pendingConfirmationAction = null;
                    sendToClient({ type: 'pending_confirmation_cancelled', reason: 'user_cancelled' });
                    return {
                      id: callId,
                      name: toolName,
                      response: { ok: true, cancelled: true, result: 'Action cancelled. Continuing to listen.' },
                    };
                  }

                  let effectiveToolName = toolName;
                  let effectiveArgs = args;
                  let outcome = null;

                  if (toolName === 'confirm_pending_action') {
                    const pending = sessionState.pendingConfirmationAction;
                    if (!pending) {
                      return {
                        id: callId,
                        name: toolName,
                        response: { ok: false, error: 'There is no pending action to confirm.' },
                      };
                    }
                    if (Date.now() > pending.expiresAt) {
                      sessionState.pendingConfirmationAction = null;
                      sendToClient({ type: 'pending_confirmation_cancelled', reason: 'expired' });
                      return {
                        id: callId,
                        name: toolName,
                        response: { ok: false, expired: true, error: 'That confirmation expired. Please repeat your command.' },
                      };
                    }
                    sessionState.pendingConfirmationAction = null;
                    sessionState._lastConfirmedRemainingSteps = Array.isArray(pending.remainingSteps) ? pending.remainingSteps : [];
                    effectiveToolName = pending.toolName;
                    effectiveArgs = { ...pending.args, confirmed: true };
                    outcome = { ok: true, clientActions: pending.actions, directContent: 'Confirmed.' };
                  } else {
                    const needsFullScreen =
                      CLIENT_ACTION_TOOLS.has(toolName) ||
                      toolName === 'read_screen_data' ||
                      toolName === 'open_screen_item' ||
                      toolName === 'module_action';
                    const activeCtx = needsFullScreen
                      ? await requestFullScreenSnapshot()
                      : sessionState.activeContext || null;
                    outcome = await runPlatformTool({
                      toolName,
                      args,
                      identity: {
                        uid: sessionState.userId || sessionState.uid || 'guest_local',
                        role: sessionState.role || 'student',
                        isAuthenticated: Boolean(sessionState.userId || sessionState.uid),
                      },
                      activeContext: activeCtx,
                    });
                  }

                  // Mandatory per-step permission gate: inspect live screen, repeat intended action as natural question, wait for explicit approval
                  if (
                    toolName !== 'confirm_pending_action' &&
                    requiresActionConfirmation(effectiveToolName, effectiveArgs) &&
                    !effectiveArgs.confirmed &&
                    outcome?.ok &&
                    Array.isArray(outcome?.clientActions) &&
                    outcome.clientActions.length > 0
                  ) {
                    const hasStepQueue = Array.isArray(outcome.stepQueue) && outcome.stepQueue.length > 0;
                    const firstStep = hasStepQueue
                      ? outcome.stepQueue[0]
                      : { toolName: effectiveToolName, args: effectiveArgs, actions: outcome.clientActions };
                    const remainingSteps = hasStepQueue ? outcome.stepQueue.slice(1) : [];

                    const confirmationPrompt = buildActionConfirmationPrompt(
                      firstStep.toolName,
                      firstStep.args,
                      { ...outcome, clientActions: firstStep.actions },
                      sessionState.currentLanguage || 'english'
                    );
                    sessionState.pendingConfirmationAction = {
                      callId,
                      toolName: firstStep.toolName,
                      args: firstStep.args,
                      actions: firstStep.actions,
                      remainingSteps,
                      confirmationPrompt,
                      expiresAt: Date.now() + 45000,
                    };
                    sendToClient({
                      type: 'pending_confirmation',
                      toolCallId: callId,
                      toolName: firstStep.toolName,
                      confirmationPrompt,
                      actions: firstStep.actions,
                    });
                    return {
                      id: callId,
                      name: toolName,
                      response: {
                        ok: true,
                        requiresUserConfirmation: true,
                        confirmationPrompt,
                        result: `Ask the user: "${confirmationPrompt}" and wait for Yes/Proceed/Haan/Kar do or No/Cancel/Nahi.`,
                      },
                    };
                  }

                  const hasClientActions = Array.isArray(outcome?.clientActions) && outcome.clientActions.length > 0;

                  if (hasClientActions || outcome?.pendingAction) {
                    let verification = null;
                    if (outcome?.ok && hasClientActions && clientWs.readyState === WebSocket.OPEN) {
                      const timeoutMs = this.toolVerificationTimeoutMs || 8000;
                      verification = await new Promise((resolve) => {
                        const timer = setTimeout(() => {
                          sessionState.pendingToolVerifications.delete(callId);
                          resolve({
                            ok: false,
                            timedOut: true,
                            message: 'Client action verification timed out before confirming UI state change.',
                          });
                        }, timeoutMs);

                        sessionState.pendingToolVerifications.set(callId, { resolve, timer });
                        sendToClient({
                          type: 'platform_action',
                          toolCallId: callId,
                          toolName: effectiveToolName,
                          args: effectiveArgs,
                          actions: outcome.clientActions || [],
                          pendingAction: outcome.pendingAction || null,
                        });
                      });
                    } else {
                      sendToClient({
                        type: 'platform_action',
                        toolCallId: callId,
                        toolName: effectiveToolName,
                        args: effectiveArgs,
                        actions: outcome.clientActions || [],
                        pendingAction: outcome.pendingAction || null,
                      });
                    }

                    if (verification) {
                      if (verification.ok) {
                        const afterSnap = await requestFullScreenSnapshot().catch(() => null);
                        const currentScreen = afterSnap
                          ? {
                              title: afterSnap.title,
                              route: afterSnap.route,
                              pageEvidence: screenEvidence(afterSnap),
                              headings: afterSnap.screenData?.headings?.slice(0, 4) || [],
                              visibleButtons: afterSnap.screenData?.visibleButtons?.slice(0, 6) || [],
                            }
                          : null;

                        const pendingQueue = toolName === 'confirm_pending_action' && Array.isArray(sessionState._lastConfirmedRemainingSteps)
                          ? sessionState._lastConfirmedRemainingSteps
                          : [];
                        sessionState._lastConfirmedRemainingSteps = null;

                        if (pendingQueue.length > 0) {
                          const nextStep = pendingQueue[0];
                          const nextPrompt = buildActionConfirmationPrompt(
                            nextStep.toolName,
                            nextStep.args,
                            { ok: true, clientActions: nextStep.actions },
                            sessionState.currentLanguage || 'english'
                          );
                          sessionState.pendingConfirmationAction = {
                            callId,
                            toolName: nextStep.toolName,
                            args: nextStep.args,
                            actions: nextStep.actions,
                            remainingSteps: pendingQueue.slice(1),
                            confirmationPrompt: nextPrompt,
                            expiresAt: Date.now() + 45000,
                          };
                          sendToClient({
                            type: 'pending_confirmation',
                            toolCallId: callId,
                            toolName: nextStep.toolName,
                            confirmationPrompt: nextPrompt,
                            actions: nextStep.actions,
                          });
                          return {
                            id: callId,
                            name: toolName,
                            response: {
                              ok: true,
                              verified: true,
                              currentScreen,
                              nextPendingConfirmation: nextPrompt,
                              result: `Step executed and verified. Current screen: ${currentScreen?.title || 'updated page'}. Now ask for separate confirmation for the next step: "${nextPrompt}"`,
                            },
                          };
                        }

                        return {
                          id: callId,
                          name: toolName,
                          response: {
                            ok: true,
                            verified: true,
                            currentScreen,
                            result: verification.message || outcome?.directContent || 'Executed and verified.',
                            results: verification.results || null,
                            data: outcome?.data || null,
                          },
                        };
                      }
                      return {
                        id: callId,
                        name: toolName,
                        response: {
                          ok: false,
                          verified: false,
                          timedOut: Boolean(verification.timedOut),
                          error: verification.message || 'Client action could not be verified.',
                        },
                      };
                    }
                  }

                  const compactData =
                    toolName === 'read_screen_data' && outcome?.data
                      ? {
                          focus: outcome.data.focus,
                          count: outcome.data.count,
                          totalVisible: outcome.data.totalVisible,
                          topItems: Array.isArray(outcome.data.items) ? outcome.data.items.slice(0, 3) : undefined,
                          headings: Array.isArray(outcome.data.headings) ? outcome.data.headings.slice(0, 6) : undefined,
                          spokenHint: 'Respond in 1-2 crisp sentences only; mention the total count and top 2-3 items, then ask what to do next.',
                        }
                      : outcome?.data || null;

                  return {
                    id: callId,
                    name: toolName,
                    response: {
                      ok: Boolean(outcome?.ok),
                      result: outcome?.directContent || (outcome?.ok ? 'Executed successfully.' : 'Action failed.'),
                      pendingConfirmation: Boolean(outcome?.pendingAction),
                      data: compactData,
                    },
                  };
                } catch (toolErr) {
                  logger.warn({ sid, toolName, err: toolErr.message }, '[GeminiLive] Native toolCall execution error');
                  return {
                    id: callId,
                    name: toolName,
                    response: {
                      ok: false,
                      error: toolErr.message || 'Tool execution failed',
                    },
                  };
                }
              })
            )
              .then((functionResponses) => {
                if (ws.readyState === WebSocket.OPEN && !sessionState.isClosing) {
                  ws.send(JSON.stringify({ toolResponse: { functionResponses } }));
                }
              })
              .catch((err) => {
                logger.warn({ sid, err: err.message }, '[GeminiLive] Failed sending toolResponse');
              });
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
            sessionState.executedToolForTurn = false;
            sessionState.backRequested = false;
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
        for (const [, pending] of sessionState.pendingToolVerifications.entries()) {
          clearTimeout(pending.timer);
          pending.resolve({ ok: false, message: 'Voice session closed before verification.' });
        }
        sessionState.pendingToolVerifications.clear();
        sessionState.pendingConfirmationAction = null;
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
          if (payload.userName) sessionState.userName = String(payload.userName).trim();
          if (Number.isFinite(payload.localHour)) sessionState.localHour = payload.localHour;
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

        if (payload.type === 'context_update' && payload.activeContext === null) {
          sessionState.activeContext = null;
          return;
        }
        if (payload.type === 'context_update' && payload.activeContext && typeof payload.activeContext === 'object') {
          const ctx = { ...payload.activeContext };
          if (ctx.screenData && typeof ctx.screenData === 'object') {
            ctx.screenData = { ...ctx.screenData };
            if (typeof ctx.screenData.visibleText === 'string' && ctx.screenData.visibleText.length > 6000) {
              ctx.screenData.visibleText = ctx.screenData.visibleText.slice(0, 6000);
            }
            if (Array.isArray(ctx.screenData.visibleJobs) && ctx.screenData.visibleJobs.length > 8) {
              ctx.screenData.visibleJobs = ctx.screenData.visibleJobs.slice(0, 8);
            }
          }
          sessionState.activeContext = ctx;
          return;
        }

        if (payload.type === 'screen_snapshot_response' && payload.requestId) {
          const pendingSnap = sessionState.pendingScreenSnapshots.get(payload.requestId);
          if (pendingSnap) {
            sessionState.pendingScreenSnapshots.delete(payload.requestId);
            clearTimeout(pendingSnap.timer);
            pendingSnap.resolve(payload.snapshot || sessionState.activeContext || null);
          }
          return;
        }

        if (payload.type === 'tool_verification') {
          const callId = payload.toolCallId;
          if (callId && sessionState.pendingToolVerifications.has(callId)) {
            const pending = sessionState.pendingToolVerifications.get(callId);
            sessionState.pendingToolVerifications.delete(callId);
            clearTimeout(pending.timer);
            pending.resolve({
              ok: Boolean(payload.ok),
              message: payload.message || '',
              results: payload.results || null,
            });
          }
          logger.info(
            { sid, toolCallId: callId, ok: payload.ok, message: payload.message },
            '[GeminiLive] Client action verification'
          );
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

          const hour = Number.isFinite(payload.localHour)
            ? payload.localHour
            : Number.isFinite(sessionState.localHour)
            ? sessionState.localHour
            : new Date().getHours();
          const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
          const firstName = String(payload.userName || sessionState.userName || '').trim().split(/\s+/)[0];
          const langHint = payload.preferredLanguage || sessionState.currentLanguage || 'english';

          sendToUpstream({
            clientContent: {
              turns: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `Greet ${firstName || 'the user'} naturally in ONE short spoken sentence as Skillo using "${timeGreeting}${firstName ? `, ${firstName}` : ''}!" in ${langHint === 'english' ? 'natural English or light Hinglish' : langHint}. Sound calm and friendly, avoid "Sir" or formal fillers, and ask how you can help today.`,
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
