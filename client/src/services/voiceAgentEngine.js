import { env } from '../config/env';
import { api } from './api';
import { auth } from './firebase';
import { getFullScreenSnapshot } from './skillioActionEngine';

/**
 * SkillVerse AI — Real-Time Google Gemini Live Conversational Voice Engine
 *
 * Implements low-latency continuous bidirectional audio streaming:
 * - Short-lived signed backend session tickets (/api/v1/ai-assistant/voice/live-session)
 * - Continuous 16kHz Int16 PCM capture via AudioWorklet (with ScriptProcessor fallback)
 * - Server VAD automatic turn detection & live input/output transcriptions
 * - Gapless 24kHz native Gemini PCM audio playback via Web Audio API + playback AnalyserNode
 * - Instant sub-50ms barge-in interruption handling (both upstream Gemini & local AEC)
 * - Proactive session ticket renewal & clean hardware/socket teardown
 */

export const INDIAN_VOICE_AGENTS = {
  aarav: {
    id: 'aarav',
    name: 'Aarav',
    label: 'Aarav (Male)',
    gender: 'male',
    tagline: 'Friendly & Relatable Mentor',
    languages: 'English • Hindi • Hinglish',
  },
  anaya: {
    id: 'anaya',
    name: 'Anaya',
    label: 'Anaya (Female)',
    gender: 'female',
    tagline: 'Warm & Expressive Guide',
    languages: 'Hindi • English • Hinglish',
  },
};

const WORKLET_PROCESSOR_SOURCE = `
class SkillioPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.chunkSamples = 512; // 32ms low-latency frames at 16kHz
    this.buffer = new Int16Array(this.chunkSamples);
    this.writeIndex = 0;
    this.phase = 0;
    this.lastSample = 0;
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input || input.length === 0) return true;

    const step = sampleRate / this.targetRate;
    let pos = this.phase;

    while (pos < input.length) {
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = idx === 0 ? this.lastSample : input[idx - 1];
      const s1 = input[idx];
      const interpolated = pos < 1 ? s0 + (s1 - s0) * pos : input[idx] + ((input[idx + 1] ?? input[idx]) - input[idx]) * frac;
      const clamped = Math.max(-1, Math.min(1, interpolated));
      this.buffer[this.writeIndex++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;

      if (this.writeIndex >= this.chunkSamples) {
        const out = this.buffer.slice(0);
        this.port.postMessage(out.buffer, [out.buffer]);
        this.writeIndex = 0;
      }
      pos += step;
    }

    this.phase = pos - input.length;
    this.lastSample = input[input.length - 1];
    return true;
  }
}
registerProcessor('skillio-pcm-capture', SkillioPcmCaptureProcessor);
`;

const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

const base64ToInt16Array = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
};

const SILENCE_REMINDER_DELAY_MS = 20000;
const WELCOME_MESSAGE_REGEX = /^(?:Hello\. I am \*\*Skillio\*\*|New session started\. Ask Skillio|👋 Hello)/i;
const DEVANAGARI_SCRIPT_REGEX = /[\u0900-\u097F]/;
const MARATHI_KEYWORD_REGEX = /(?:कसे|आहेस|काय|सांगा|समजून|करा|आहे|नाही|झाले|मराठी|मी|तुम्ही|बोला|ऐकत)/;
const EXPLICIT_HINDI_REGEX = /\b(?:in|to)\s+hindi\b|\bhindi\s+me(?:in)?\b/i;
const EXPLICIT_MARATHI_REGEX = /\b(?:in|to)\s+marathi\b|\bmarathi\s+(?:madhe|me|mein)\b/i;
const EXPLICIT_ENGLISH_REGEX = /\b(?:in|to)\s+english\b|\benglish\s+me(?:in)?\b/i;
const LANGUAGE_MENU_REGEX = /\b(?:english|hindi|marathi)\s*,\s*(?:hindi|marathi|english)\b/i;
const CORE_HINGLISH_REGEX = /\b(kya|kaise|kyun|kyunki|batao|bataiye|samjhao|samajh|karo|karna|karenge|hoga|hota|hain|hoon|bhai|kijiye|pehle|dusra|aasan|bhasha|mein|chahiye|nahi|nhi|haan|bolo|accha|achha|theek|thik|bilkul|phir|abhi|matlab|raha|rahi|sakta|sakti|suno)\b/i;
const SECONDARY_HINGLISH_REGEX = /\b(hai|mera|meri|tum|aap|apna)\b/i;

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

class VoiceAgentEngine {
  constructor() {
    this.state = 'idle';
    this.listeners = new Map();

    // Media & Audio nodes
    this.mediaStream = null;
    this.captureContext = null;
    this.captureSource = null;
    this.captureAnalyser = null;
    this.workletNode = null;
    this.scriptProcessor = null;
    this.workletBlobUrl = null;
    this.mutedSinkGain = null;

    this.playbackContext = null;
    this.playbackAnalyser = null;
    this.activeAudioSources = new Set();
    this.nextPlaybackTime = 0;
    this.isPlayingAudio = false;
    this.speakingStartedAt = 0;
    this.serverTurnCompleted = false;

    // Transport & Session security
    this.ws = null;
    this.sessionToken = null;
    this.sessionExpiresAtMs = 0;
    this.sessionRenewTimer = null;
    this.pingInterval = null;
    this.reconnectAttempts = 0;
    this.isStopping = false;
    this.sessionAttemptId = 0;
    this.sessionRequestController = null;
    this.modelPreference = 'auto';

    // Flags & VAD telemetry
    this.isMicMuted = false;
    this.animFrameId = null;
    this.thinkingWatchdog = null;
    this.lastVocalRmsTime = 0;
    this.speechEnergyFrames = 0;
    this.bargeInFrames = 0;
    this.inUtterance = false;
    this.preRollFrames = [];
    this.ambientNoiseFloor = 0.012;
    this.dynamicSpeechThreshold = 0.028;

    // 60-second continuous listening silence reminder state
    this.silenceReminderDelayMs = SILENCE_REMINDER_DELAY_MS;
    this.silenceReminderTimer = null;
    this.silenceReminderWatchdog = null;
    this.silenceReminderPlayed = false;
    this.silenceReminderInFlight = false;
    this.silenceReminderPlaying = false;
    this.ignoreIncomingSilenceReminder = false;
    this.pendingGreeting = false;
    this.pendingGreetingWatchdog = null;
    this.detectedConversationLanguage = 'english';

    // Callbacks & active conversation snapshot
    this.onTurnComplete = null;
    this.getConversationHistory = null;
    this.activeContext = null;
    this.activeVoiceAgentId = 'aarav';
    this.currentUserTranscript = '';
    this.currentAiTranscript = '';
    this.lastFinalizedUserText = '';
    this.lastError = null;
    this.lastErrorCode = null;

    // Bind methods to guard against any context detachment
    this.clearPendingGreeting = this.clearPendingGreeting.bind(this);
    this.markPendingGreeting = this.markPendingGreeting.bind(this);
    this.stopSession = this.stopSession.bind(this);
    this.clearThinkingWatchdog = this.clearThinkingWatchdog.bind(this);
    this.cancelPendingSilenceReminder = this.cancelPendingSilenceReminder.bind(this);

    if (typeof window !== 'undefined') {
      try {
        let stored = localStorage.getItem('skillverse_voice_agent_id');
        if (stored === 'ananya') {
          stored = 'anaya';
          localStorage.setItem('skillverse_voice_agent_id', 'anaya');
        }
        if (stored && INDIAN_VOICE_AGENTS[stored]) {
          this.activeVoiceAgentId = stored;
        }
      } catch { }
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    this.listeners.get(event)?.delete(callback);
  }

  emit(event, data) {
    this.listeners.get(event)?.forEach((cb) => {
      try {
        cb(data);
      } catch (err) {
        console.warn(`[VoiceAgentEngine] Listener error (${event}):`, err);
      }
    });
  }

  setState(newState, meta = {}) {
    if (this.state === newState && !meta.force) return;
    this.state = newState;
    if (newState === 'error') {
      this.lastError = meta.error || this.lastError || null;
      this.lastErrorCode = meta.code || this.lastErrorCode || null;
    } else {
      this.lastError = null;
      this.lastErrorCode = null;
    }
    if (newState === 'user_speaking') {
      this.onUserSpeechActivity();
    }
    this.emit('state_change', { state: newState, ...meta });
    this.syncSilenceReminderTimer();
  }

  updateLanguageFromText(text) {
    const next = detectVoiceConversationLanguage(text, null);
    if (next) {
      this.detectedConversationLanguage = next;
    }
  }

  updateLanguageFromHistory(history = []) {
    this.detectedConversationLanguage = resolveVoiceHistoryLanguage(
      history,
      this.detectedConversationLanguage || 'english'
    );
  }

  detectCurrentLanguage() {
    if (this.currentUserTranscript) {
      const fromLive = detectVoiceConversationLanguage(this.currentUserTranscript, null);
      if (fromLive) return fromLive;
    }
    return this.detectedConversationLanguage || 'english';
  }

  markPendingGreeting() {
    this.clearPendingGreeting();
    this.pendingGreeting = true;
    this.pendingGreetingWatchdog = setTimeout(() => {
      this.clearPendingGreeting();
      this.syncSilenceReminderTimer();
    }, 10000);
  }

  clearPendingGreeting() {
    this.pendingGreeting = false;
    if (this.pendingGreetingWatchdog) {
      clearTimeout(this.pendingGreetingWatchdog);
      this.pendingGreetingWatchdog = null;
    }
  }

  clearSilenceReminderTimer() {
    if (this.silenceReminderTimer) {
      clearTimeout(this.silenceReminderTimer);
      this.silenceReminderTimer = null;
    }
  }

  clearSilenceReminderWatchdog() {
    if (this.silenceReminderWatchdog) {
      clearTimeout(this.silenceReminderWatchdog);
      this.silenceReminderWatchdog = null;
    }
  }

  cancelPendingSilenceReminder() {
    this.clearSilenceReminderTimer();
    this.clearSilenceReminderWatchdog();
    const wasActive = this.silenceReminderInFlight || this.silenceReminderPlaying;
    if (this.silenceReminderInFlight) {
      this.ignoreIncomingSilenceReminder = true;
      this.silenceReminderInFlight = false;
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          this.ws.send(JSON.stringify({ type: 'cancel_silence_reminder' }));
        } catch { }
      }
    }
    if (this.silenceReminderPlaying) {
      this.ignoreIncomingSilenceReminder = true;
      this.stopAudioPlayback();
      this.silenceReminderPlaying = false;
    }
    return wasActive;
  }

  onUserSpeechActivity() {
    this.clearPendingGreeting();
    this.silenceReminderPlayed = false;
    if (
      this.silenceReminderTimer ||
      this.silenceReminderInFlight ||
      this.silenceReminderPlaying
    ) {
      this.cancelPendingSilenceReminder();
    }
  }

  isEligibleForSilenceReminder() {
    return Boolean(
      !this.isStopping &&
      this.ws &&
      this.ws.readyState === WebSocket.OPEN &&
      this.state === 'listening' &&
      !this.isMicMuted &&
      !this.inUtterance &&
      !this.isPlayingAudio &&
      !this.pendingGreeting &&
      !this.silenceReminderPlayed &&
      !this.silenceReminderInFlight &&
      !this.silenceReminderPlaying
    );
  }

  syncSilenceReminderTimer() {
    if (!this.isEligibleForSilenceReminder()) {
      this.clearSilenceReminderTimer();
      return;
    }
    if (this.silenceReminderTimer) {
      return;
    }
    this.silenceReminderTimer = setTimeout(() => {
      this.silenceReminderTimer = null;
      this.handleSilenceReminderTimeout();
    }, this.silenceReminderDelayMs);
  }

  handleSilenceReminderTimeout() {
    if (
      this.isStopping ||
      !this.ws ||
      this.ws.readyState !== WebSocket.OPEN ||
      this.state !== 'listening' ||
      this.isMicMuted ||
      this.pendingGreeting ||
      this.silenceReminderPlayed ||
      this.silenceReminderInFlight ||
      this.silenceReminderPlaying ||
      this.isPlayingAudio
    ) {
      return;
    }

    if (this.inUtterance) {
      // Wait briefly if user mic onset was just detected so we never interrupt user speech
      this.clearSilenceReminderTimer();
      this.silenceReminderTimer = setTimeout(() => {
        this.silenceReminderTimer = null;
        this.handleSilenceReminderTimeout();
      }, 450);
      return;
    }

    this.silenceReminderPlayed = true;
    this.silenceReminderInFlight = true;
    this.ignoreIncomingSilenceReminder = false;

    const language = this.detectCurrentLanguage();
    this.clearSilenceReminderWatchdog();
    this.silenceReminderWatchdog = setTimeout(() => {
      this.silenceReminderInFlight = false;
    }, 10000);

    try {
      this.ws.send(JSON.stringify({
        type: 'silence_reminder',
        language,
      }));
    } catch {
      this.clearSilenceReminderWatchdog();
      this.silenceReminderInFlight = false;
    }
  }

  getState() {
    return this.state;
  }

  getVoiceAgent() {
    return INDIAN_VOICE_AGENTS[this.activeVoiceAgentId] || INDIAN_VOICE_AGENTS.aarav;
  }

  setVoiceAgent(voiceAgentId) {
    const normalizedId = String(voiceAgentId || 'aarav').toLowerCase() === 'ananya'
      ? 'anaya'
      : String(voiceAgentId || 'aarav').toLowerCase();
    if (!INDIAN_VOICE_AGENTS[normalizedId]) return;
    const changed = this.activeVoiceAgentId !== normalizedId;
    this.activeVoiceAgentId = normalizedId;

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('skillverse_voice_agent_id', normalizedId);
      } catch { }
    }
    this.emit('voice_agent_changed', { voiceAgent: this.getVoiceAgent() });

    // Hot-swap live session voice cleanly while preserving conversation memory
    if (changed && this.ws && this.ws.readyState === WebSocket.OPEN && !this.isStopping) {
      this.silenceReminderInFlight = false;
      this.silenceReminderPlaying = false;
      this.clearSilenceReminderWatchdog();
      this.stopAudioPlayback();
      this.currentAiTranscript = '';
      try {
        this.ws.send(JSON.stringify({ type: 'set_voice', voiceAgentId: normalizedId }));
      } catch { }
    }
  }

  scheduleTurnCommitTimer() {
    // Retained as safe no-op helper; Gemini Live performs server-side VAD turn detection continuously
  }

  generateLocalFallback() {
    return 'I am listening. Please try speaking again or check your network connection.';
  }

  clearThinkingWatchdog() {
    if (this.thinkingWatchdog) {
      clearTimeout(this.thinkingWatchdog);
      this.thinkingWatchdog = null;
    }
  }

  startThinkingWatchdog(timeoutMs = 14000) {
    this.clearThinkingWatchdog();
    this.thinkingWatchdog = setTimeout(() => {
      if (this.state === 'thinking') {
        this.setState('listening');
      }
    }, timeoutMs);
  }

  resolveWebSocketUrl(wsPath, token) {
    const configuredBase = env.api?.baseURL || '';
    const path = wsPath || '/api/v1/voice/live';
    const encodedToken = encodeURIComponent(token);

    if (configuredBase.startsWith('http://') || configuredBase.startsWith('https://')) {
      const parsed = new URL(configuredBase);
      const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${parsed.host}${path}?token=${encodedToken}`;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}${path}?token=${encodedToken}`;
  }

  async requestShortLivedSession(attemptId = this.sessionAttemptId) {
    const maxRetries = 2;
    let lastError = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (attemptId !== this.sessionAttemptId || this.isStopping) {
        const cancelled = new Error('Voice session startup cancelled.');
        cancelled.code = 'SESSION_CANCELLED';
        throw cancelled;
      }

      if (this.sessionRequestController) {
        try {
          this.sessionRequestController.abort();
        } catch { }
      }
      const controller = new AbortController();
      this.sessionRequestController = controller;

      try {
        const res = await api.post(
          '/ai-assistant/voice/live-session',
          { modelPreference: this.modelPreference || 'auto' },
          { signal: controller.signal }
        );
        const data = res?.data || res;
        if (!data?.token) {
          throw new Error(res?.message || 'Server did not return a valid live voice ticket.');
        }
        this.sessionToken = data.token;
        this.sessionExpiresAtMs = data.expiresAtMs || Date.now() + 900000;
        this.scheduleProactiveRenewal();
        return data;
      } catch (err) {
        if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
          const cancelled = new Error('Voice session request was cancelled.');
          cancelled.code = 'SESSION_CANCELLED';
          throw cancelled;
        }
        lastError = err;
        const status = err.status;
        const isTransient = !status || status === 500 || status === 503 || status === 504;
        if (!isTransient || attempt >= maxRetries) {
          throw err;
        }
        // Limited exponential backoff (450ms -> 950ms + slight jitter) on transient failures only
        const backoffMs = 450 * Math.pow(2, attempt) + Math.floor(Math.random() * 120);
        await new Promise((r) => setTimeout(r, backoffMs));
      } finally {
        if (this.sessionRequestController === controller) {
          this.sessionRequestController = null;
        }
      }
    }

    throw lastError || new Error('Could not acquire voice session ticket.');
  }

  scheduleProactiveRenewal() {
    if (this.sessionRenewTimer) {
      clearTimeout(this.sessionRenewTimer);
      this.sessionRenewTimer = null;
    }
    const remaining = this.sessionExpiresAtMs - Date.now();
    // Renew smoothly 75s before ticket expiration
    const renewDelay = Math.max(15000, remaining - 75000);
    this.sessionRenewTimer = setTimeout(() => {
      this.renewSessionSilently();
    }, renewDelay);
  }

  async renewSessionSilently() {
    if (!this.sessionToken || this.isStopping || this.state === 'idle' || this.state === 'error') {
      return;
    }
    try {
      const res = await api.post('/ai-assistant/voice/live-session/renew', {
        token: this.sessionToken,
      });
      const data = res?.data || res;
      if (data?.token) {
        this.sessionToken = data.token;
        this.sessionExpiresAtMs = data.expiresAtMs || Date.now() + 900000;
        this.scheduleProactiveRenewal();
      }
    } catch (err) {
      console.warn('[VoiceAgentEngine] Silent session renewal notice:', err.message);
    }
  }

  /**
   * Initialize continuous real-time microphone capture + Gemini Live WebSocket relay.
   */
  async startSession({
    onTurnComplete,
    getConversationHistory,
    activeContext,
    modelPreference = 'auto',
  } = {}) {
    if (
      ['connecting', 'listening', 'thinking', 'speaking', 'user_speaking'].includes(this.state) &&
      this.ws &&
      this.ws.readyState === WebSocket.OPEN
    ) {
      if (activeContext) this.sendContextUpdate(activeContext);
      return { reused: true };
    }

    // Release stale resources without dismissing the voice panel being opened.
    this.stopSession({ restarting: true });

    const attemptId = ++this.sessionAttemptId;
    this.isStopping = false;
    this.isMicMuted = false;
    this.reconnectAttempts = 0;
    this.modelPreference = modelPreference || 'auto';
    this.onTurnComplete = onTurnComplete;
    this.getConversationHistory = getConversationHistory;
    this.activeContext = activeContext || null;
    this.currentUserTranscript = '';
    this.currentAiTranscript = '';
    this.hasSentInitialGreet = false;

    this.setState('connecting');

    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone capture is not supported in this browser.');
      }

      // 1. Acquire microphone with hardware echo cancellation (AEC) & noise suppression
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true },
          channelCount: 1,
        },
      });
      if (attemptId !== this.sessionAttemptId || this.isStopping) {
        stream.getTracks().forEach((t) => { try { t.stop(); } catch { } });
        return;
      }
      this.mediaStream = stream;

      // 2. Initialize capture AudioContext & 16kHz PCM worklet pipeline
      await this.setupCapturePipeline();
      if (attemptId !== this.sessionAttemptId || this.isStopping) {
        this.cleanupHardwareOnly();
        return;
      }

      // 3. Initialize 24kHz AudioContext for native Gemini audio playback
      await this.setupPlaybackPipeline();
      if (attemptId !== this.sessionAttemptId || this.isStopping) {
        this.cleanupHardwareOnly();
        return;
      }

      // 4. Acquire short-lived signed session ticket (with limited backoff) & open relay
      await this.openLiveConnection(attemptId);
      if (attemptId !== this.sessionAttemptId || this.isStopping) {
        this.cleanupHardwareOnly();
        return;
      }

      // 5. Start 60fps real-audio orb visualizer & AEC barge-in monitor
      this.startAudioVisualizerLoop();
      this.emit('session_started');
    } catch (err) {
      if (err?.code === 'SESSION_CANCELLED' || attemptId !== this.sessionAttemptId || this.isStopping) {
        this.cleanupHardwareOnly();
        return;
      }
      const friendly = this.normalizeStartupError(err);
      this.setState('error', { error: friendly, code: err?.code });
      this.cleanupHardwareOnly();
    }
  }

  normalizeStartupError(err) {
    if (!err) return 'Unable to start voice conversation.';
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return 'Microphone permission denied. Allow mic access in your browser settings and tap retry.';
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return 'No microphone device found. Connect a microphone and try again.';
    }
    if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      return 'Your microphone is busy in another app. Close that app and retry.';
    }
    if (err.code === 'PROVIDER_QUOTA_EXHAUSTED') {
      return err.message || 'Selected provider has no remaining credits. Switch to Auto Router.';
    }
    if (err.code === 'GEMINI_KEY_MISSING') {
      return 'Voice service is missing server API configuration.';
    }
    if (err.code === 'BACKEND_UNREACHABLE' || err.isNetworkError || err.status === 503) {
      return 'Could not reach the voice server. Make sure the backend server is running and tap Retry.';
    }
    if (err.status >= 500) {
      return 'The voice server ran into a temporary issue. Please try again in a moment.';
    }
    return err.message || 'Could not start real-time voice connection.';
  }

  async setupCapturePipeline() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.captureContext = new AudioCtx();
    if (this.captureContext.state === 'suspended') {
      await this.captureContext.resume();
    }

    this.captureSource = this.captureContext.createMediaStreamSource(this.mediaStream);
    this.captureAnalyser = this.captureContext.createAnalyser();
    this.captureAnalyser.fftSize = 256;
    this.captureAnalyser.smoothingTimeConstant = 0.78;
    this.captureSource.connect(this.captureAnalyser);

    // Silent sink prevents Chrome from suspending unrouted audio graph without creating mic feedback
    this.mutedSinkGain = this.captureContext.createGain();
    this.mutedSinkGain.gain.value = 0;
    this.mutedSinkGain.connect(this.captureContext.destination);

    if (this.captureContext.audioWorklet && typeof Blob !== 'undefined') {
      try {
        const blob = new Blob([WORKLET_PROCESSOR_SOURCE], { type: 'application/javascript' });
        this.workletBlobUrl = URL.createObjectURL(blob);
        await this.captureContext.audioWorklet.addModule(this.workletBlobUrl);

        this.workletNode = new AudioWorkletNode(this.captureContext, 'skillio-pcm-capture');
        this.workletNode.port.onmessage = (event) => {
          this.handlePcmFrame(event.data);
        };

        this.captureSource.connect(this.workletNode);
        this.workletNode.connect(this.mutedSinkGain);
        return;
      } catch (workletErr) {
        console.warn('[VoiceAgentEngine] AudioWorklet fallback to ScriptProcessor:', workletErr.message);
      }
    }

    // Fallback for environments restricting Blob AudioWorklet URLs
    const processor = this.captureContext.createScriptProcessor(1024, 1, 1);
    const inputRate = this.captureContext.sampleRate;
    const step = inputRate / 16000;
    let phase = 0;

    processor.onaudioprocess = (event) => {
      if (this.isMicMuted || this.isStopping) return;
      const input = event.inputBuffer.getChannelData(0);
      const outLen = Math.floor((input.length - phase) / step);
      if (outLen <= 0) return;

      const pcm = new Int16Array(outLen);
      let pos = phase;
      for (let i = 0; i < outLen; i++) {
        const idx = Math.floor(pos);
        const frac = pos - idx;
        const sample = input[idx] + ((input[idx + 1] ?? input[idx]) - input[idx]) * frac;
        const clamped = Math.max(-1, Math.min(1, sample));
        pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
        pos += step;
      }
      phase = pos - input.length;
      this.handlePcmFrame(pcm.buffer);
    };

    this.captureSource.connect(processor);
    processor.connect(this.mutedSinkGain);
    this.scriptProcessor = processor;
  }

  async setupPlaybackPipeline() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    try {
      this.playbackContext = new AudioCtx({ sampleRate: 24000 });
    } catch {
      this.playbackContext = new AudioCtx();
    }

    if (this.playbackContext.state === 'suspended') {
      await this.playbackContext.resume();
    }

    this.playbackAnalyser = this.playbackContext.createAnalyser();
    this.playbackAnalyser.fftSize = 256;
    this.playbackAnalyser.smoothingTimeConstant = 0.78;
    this.playbackAnalyser.connect(this.playbackContext.destination);
    this.nextPlaybackTime = 0;
  }

  handlePcmFrame(arrayBuffer) {
    if (this.isMicMuted || this.isStopping) return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const int16 = new Int16Array(arrayBuffer);
    let sumSq = 0;
    for (let i = 0; i < int16.length; i++) {
      const s = int16[i] / 32768;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, int16.length));
    const now = Date.now();
    const base64 = arrayBufferToBase64(arrayBuffer);

    // Maintain 160ms circular pre-roll so word onsets are never clipped
    this.preRollFrames.push(base64);
    if (this.preRollFrames.length > 5) {
      this.preRollFrames.shift();
    }

    const sendFrame = (b64) => {
      try {
        this.ws.send(JSON.stringify({ type: 'pcm_audio', data: b64 }));
      } catch { }
    };

    const flushPreRoll = () => {
      while (this.preRollFrames.length > 1) {
        sendFrame(this.preRollFrames.shift());
      }
      this.preRollFrames = [];
    };

    // During AI playback, apply echo-guarded barge-in detection before forwarding audio
    if (this.isPlayingAudio || this.state === 'speaking') {
      const withinGrace = this.speakingStartedAt && now - this.speakingStartedAt < 220;
      const bargeThreshold = Math.max(0.068, this.ambientNoiseFloor * 3.0);
      if (!withinGrace && rms > bargeThreshold) {
        this.bargeInFrames += 1;
        if (this.bargeInFrames >= 4) {
          this.handleBargeIn();
          this.inUtterance = true;
          this.speechEnergyFrames = 4;
          this.lastVocalRmsTime = now;
          flushPreRoll();
          sendFrame(base64);
        }
      } else {
        this.bargeInFrames = Math.max(0, this.bargeInFrames - 1);
      }
      return;
    }

    const speechThreshold = Math.max(0.014, this.ambientNoiseFloor * 2.2);
    const continuationThreshold = Math.max(0.009, this.ambientNoiseFloor * 1.5);
    const activeThreshold = this.inUtterance ? continuationThreshold : speechThreshold;

    if (rms > activeThreshold) {
      if (!this.inUtterance) {
        this.inUtterance = true;
        this.speechEnergyFrames = 0;
        flushPreRoll();
      }
      this.speechEnergyFrames += 1;
      this.lastVocalRmsTime = now;
      if (this.speechEnergyFrames >= 4) {
        this.onUserSpeechActivity();
        if (this.state === 'listening') {
          this.setState('user_speaking');
        }
      }
      sendFrame(base64);
      return;
    }

    if (this.inUtterance) {
      // Allow crisp natural inter-word pauses (420ms) before committing end-of-speech
      if (now - this.lastVocalRmsTime < 420) {
        sendFrame(base64);
        return;
      }

      const wasRealSpeech = this.speechEnergyFrames >= 7;
      this.inUtterance = false;
      this.speechEnergyFrames = 0;
      this.preRollFrames = [];

      if (wasRealSpeech) {
        try {
          this.ws.send(JSON.stringify({ type: 'audio_stream_end' }));
        } catch { }
        if (this.state === 'user_speaking' || this.state === 'listening') {
          this.setState('thinking');
          this.startThinkingWatchdog(12000);
        }
      } else if (this.state === 'user_speaking') {
        this.setState('listening');
      } else {
        this.syncSilenceReminderTimer();
      }
      return;
    }

    // Idle room ambient calibration without streaming stationary background noise
    this.ambientNoiseFloor = Math.max(0.005, Math.min(0.065, this.ambientNoiseFloor * 0.96 + rms * 0.04));
    this.dynamicSpeechThreshold = Math.max(0.015, Math.min(0.085, this.ambientNoiseFloor * 2.4));
  }

  async openLiveConnection(attemptId = this.sessionAttemptId) {
    const ticket = await this.requestShortLivedSession(attemptId);
    if (attemptId !== this.sessionAttemptId || this.isStopping) {
      const cancelled = new Error('Voice session cancelled.');
      cancelled.code = 'SESSION_CANCELLED';
      throw cancelled;
    }
    const wsUrl = this.resolveWebSocketUrl(ticket.wsPath, ticket.token);

    await new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      const handshakeTimeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            ws.close(1000, 'Handshake timeout');
          } catch { }
          reject(new Error('Voice connection timed out. Please try again.'));
        }
      }, 12000);

      ws.onopen = () => {
        const history = typeof this.getConversationHistory === 'function'
          ? this.getConversationHistory()
          : [];
        ws.send(
          JSON.stringify({
            type: 'init',
            voiceAgentId: this.activeVoiceAgentId,
            history: history.slice(-10),
            activeContext: this.activeContext,
            userId: auth?.currentUser?.uid || null,
            userName: auth?.currentUser?.displayName || null,
            localHour: new Date().getHours(),
          })
        );

        if (this.pingInterval) clearInterval(this.pingInterval);
        this.pingInterval = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: 'ping' }));
            } catch { }
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type === 'gemini_live_ready') {
          if (!settled) {
            settled = true;
            clearTimeout(handshakeTimeout);
            this.reconnectAttempts = 0;
            const history = typeof this.getConversationHistory === 'function'
              ? this.getConversationHistory()
              : [];
            this.updateLanguageFromHistory(history);
            const hasUserTurns = history.some((m) => m?.role === 'user');
            const shouldGreet = !this.hasSentInitialGreet && !hasUserTurns && ws.readyState === WebSocket.OPEN;
            if (shouldGreet) {
              this.markPendingGreeting();
            }
            this.setState('listening');
            if (shouldGreet) {
              this.hasSentInitialGreet = true;
              try {
                ws.send(JSON.stringify({
                  type: 'greet',
                  userName: auth?.currentUser?.displayName || null,
                  localHour: new Date().getHours(),
                  preferredLanguage: this.currentLanguage || 'english',
                }));
              } catch {
                this.clearPendingGreeting();
                this.syncSilenceReminderTimer();
              }
            }
            resolve();
          } else {
            this.setState('listening');
          }
          return;
        }

        this.handleRelayMessage(msg);

        if (!settled && msg.type === 'error') {
          settled = true;
          clearTimeout(handshakeTimeout);
          reject(new Error(msg.message || 'Voice relay rejected session.'));
        }
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(handshakeTimeout);
          reject(new Error('Could not connect to the live voice gateway.'));
        }
      };

      ws.onclose = (event) => {
        if (this.pingInterval) {
          clearInterval(this.pingInterval);
          this.pingInterval = null;
        }
        if (!settled) {
          settled = true;
          clearTimeout(handshakeTimeout);
          reject(new Error(event.reason || 'Live voice connection closed unexpectedly.'));
          return;
        }
        this.handleUnexpectedClose(event);
      };
    });
  }

  handleRelayMessage(msg) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'platform_action') {
      this.emit('platform_action', msg);
      return;
    }

    if (msg.type === 'pending_confirmation') {
      this.emit('pending_confirmation', msg);
      return;
    }

    if (msg.type === 'pending_confirmation_cancelled') {
      this.emit('pending_confirmation_cancelled', msg);
      return;
    }

    if (msg.type === 'user_transcript') {
      const text = (msg.text || '').trim();
      if (text) {
        this.onUserSpeechActivity();
        this.updateLanguageFromText(text);
        this.currentUserTranscript = text;
        if (msg.isFinal) {
          if (this.lastFinalizedUserText === text) return;
          this.lastFinalizedUserText = text;
          this.emit('user_transcript', { text, isFinal: true });
          if (typeof this.onTurnComplete === 'function') {
            this.onTurnComplete({ role: 'user', content: text });
          }
        } else {
          if (this.lastFinalizedUserText && text !== this.lastFinalizedUserText) {
            this.lastFinalizedUserText = '';
          }
          this.emit('user_transcript', { text, isFinal: false });
        }
      }
      return;
    }

    if (msg.type === 'ai_transcript') {
      if (msg.isSilenceReminder) return;
      const text = (msg.text || '').trim();
      if (text) {
        this.clearPendingGreeting();
        this.clearThinkingWatchdog();
        this.updateLanguageFromText(text);
        this.currentAiTranscript = text;
        this.emit('ai_transcript', { text, isFinal: false });
      }
      return;
    }

    if (msg.type === 'ai_audio' && msg.data) {
      if (msg.isSilenceReminder) {
        this.clearSilenceReminderWatchdog();
        if (
          this.ignoreIncomingSilenceReminder ||
          this.isStopping ||
          this.isMicMuted ||
          this.inUtterance ||
          this.state === 'user_speaking' ||
          this.state === 'thinking'
        ) {
          if (!this.ignoreIncomingSilenceReminder) {
            this.cancelPendingSilenceReminder();
          }
          return;
        }
        this.silenceReminderPlaying = true;
      } else {
        this.clearPendingGreeting();
        this.cancelPendingSilenceReminder();
      }
      this.clearThinkingWatchdog();
      this.serverTurnCompleted = false;
      this.enqueuePlaybackPcmChunk(msg.data, msg.sampleRate || 24000);
      return;
    }

    if (msg.type === 'ai_turn_complete') {
      this.clearThinkingWatchdog();
      if (msg.isSilenceReminder) {
        this.silenceReminderInFlight = false;
        this.clearSilenceReminderWatchdog();
        if (this.ignoreIncomingSilenceReminder) {
          this.ignoreIncomingSilenceReminder = false;
          this.silenceReminderPlaying = false;
          return;
        }
        this.serverTurnCompleted = true;
        if (this.activeAudioSources.size === 0 && !this.isStopping) {
          this.isPlayingAudio = false;
          this.silenceReminderPlaying = false;
          if (this.state === 'speaking') {
            this.setState('listening');
          }
        }
        return;
      }

      this.clearPendingGreeting();
      this.serverTurnCompleted = true;
      const finalText = (msg.fullText || this.currentAiTranscript || '').trim();
      if (finalText) {
        this.updateLanguageFromText(finalText);
        this.emit('ai_transcript', { text: finalText, isFinal: true });
        if (typeof this.onTurnComplete === 'function') {
          this.onTurnComplete({ role: 'assistant', content: finalText });
        }
      }
      this.currentAiTranscript = '';
      this.currentUserTranscript = '';
      this.lastFinalizedUserText = '';

      if (this.activeAudioSources.size === 0 && !this.isStopping) {
        this.isPlayingAudio = false;
        this.setState('listening');
      }
      return;
    }

    if (msg.type === 'request_screen_snapshot' && msg.requestId) {
      try {
        const snapshot = this.activeContext ? getFullScreenSnapshot() : null;
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({
            type: 'screen_snapshot_response',
            requestId: msg.requestId,
            snapshot,
          }));
        }
      } catch { }
      return;
    }

    if (msg.type === 'interrupted') {
      this.clearPendingGreeting();
      this.clearThinkingWatchdog();
      this.stopAudioPlayback();
      this.silenceReminderInFlight = false;
      this.silenceReminderPlaying = false;
      this.silenceReminderPlayed = false;
      this.currentAiTranscript = '';
      this.lastFinalizedUserText = '';
      if (!this.isStopping) {
        if (msg.isSilenceReminder && this.state === 'user_speaking') {
          return;
        }
        this.setState('listening', { interrupted: true });
      }
      return;
    }

    if (msg.type === 'diagnostic' && msg.metric) {
      this.emit('diagnostic_metric', { metric: msg.metric, ms: msg.ms });
      return;
    }

    if (msg.type === 'session_expiring') {
      this.renewSessionSilently();
      return;
    }

    if (msg.type === 'session_renewed' && msg.expiresAt) {
      const parsed = Date.parse(msg.expiresAt);
      if (!Number.isNaN(parsed)) {
        this.sessionExpiresAtMs = parsed;
        this.scheduleProactiveRenewal();
      }
      return;
    }

    if (msg.type === 'status' && msg.state === 'reconnecting') {
      this.setState('reconnecting');
      return;
    }

    if (msg.type === 'session_expired') {
      this.stopAudioPlayback();
      this.setState('error', {
        error: msg.message || 'Voice session expired. Tap Reconnect to continue.',
      });
      return;
    }

    if (msg.type === 'error') {
      this.clearThinkingWatchdog();
      this.clearPendingGreeting();
      this.cancelPendingSilenceReminder();
      this.stopAudioPlayback();
      this.setState('error', {
        error: msg.message || 'Live voice service encountered an error.',
      });
    }
  }

  enqueuePlaybackPcmChunk(base64Data, sampleRate = 24000) {
    if (!this.playbackContext || this.isStopping) return;

    if (this.playbackContext.state === 'suspended') {
      this.playbackContext.resume().catch(() => { });
    }

    const int16 = base64ToInt16Array(base64Data);
    if (int16.length === 0) return;

    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const audioBuffer = this.playbackContext.createBuffer(1, float32.length, sampleRate);
    audioBuffer.copyToChannel(float32, 0);

    const source = this.playbackContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.playbackAnalyser);

    const now = this.playbackContext.currentTime;
    const startAt = Math.max(now + 0.015, this.nextPlaybackTime || now + 0.015);
    this.nextPlaybackTime = startAt + audioBuffer.duration;

    this.activeAudioSources.add(source);
    if (!this.isPlayingAudio) {
      this.isPlayingAudio = true;
      this.speakingStartedAt = Date.now();
    }
    this.setState('speaking');

    source.onended = () => {
      this.activeAudioSources.delete(source);
      if (this.activeAudioSources.size === 0 && this.serverTurnCompleted && !this.isStopping) {
        this.isPlayingAudio = false;
        this.silenceReminderPlaying = false;
        this.speakingStartedAt = 0;
        this.nextPlaybackTime = 0;
        this.setState('listening');
      }
    };

    try {
      source.start(startAt);
    } catch {
      this.activeAudioSources.delete(source);
    }
  }

  stopAudioPlayback() {
    this.serverTurnCompleted = false;
    this.isPlayingAudio = false;
    this.silenceReminderPlaying = false;
    this.speakingStartedAt = 0;
    this.nextPlaybackTime = 0;

    for (const src of this.activeAudioSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch { }
    }
    this.activeAudioSources.clear();
  }

  handleBargeIn() {
    this.stopAudioPlayback();
    this.onUserSpeechActivity();
    this.currentAiTranscript = '';
    this.lastFinalizedUserText = '';
    this.bargeInFrames = 0;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'interrupt' }));
      } catch { }
    }
    this.setState('user_speaking', { interrupted: true });
  }

  async handleUnexpectedClose(event) {
    if (this.isStopping || this.state === 'idle') return;

    // Auth / origin / key failure should not endlessly retry
    if (event.code === 4401 || event.code === 4403 || event.code === 4503) {
      this.stopAudioPlayback();
      this.setState('error', {
        error: event.code === 4401
          ? 'Voice session expired. Tap Reconnect to start a fresh session.'
          : event.reason || 'Voice connection rejected by server.',
      });
      return;
    }

    if (this.reconnectAttempts < 2) {
      const attemptId = this.sessionAttemptId;
      this.reconnectAttempts += 1;
      this.stopAudioPlayback();
      this.setState('reconnecting');
      const delayMs = 700 * Math.pow(2, this.reconnectAttempts - 1);
      await new Promise((r) => setTimeout(r, delayMs));
      if (this.isStopping || attemptId !== this.sessionAttemptId) return;
      try {
        await this.openLiveConnection(attemptId);
      } catch (err) {
        if (err?.code === 'SESSION_CANCELLED' || attemptId !== this.sessionAttemptId || this.isStopping) return;
        this.handleUnexpectedClose({ code: 1006, reason: this.normalizeStartupError(err) });
      }
    } else {
      this.stopAudioPlayback();
      this.setState('error', {
        error: 'Voice connection lost. Check your connection and tap Retry.',
      });
    }
  }

  startAudioVisualizerLoop() {
    if (!this.captureAnalyser) return;
    const captureBins = new Uint8Array(this.captureAnalyser.frequencyBinCount);
    const playbackBins = this.playbackAnalyser
      ? new Uint8Array(this.playbackAnalyser.frequencyBinCount)
      : null;

    let calibrationFrames = 0;
    let noiseAccum = 0;

    const tick = () => {
      if (this.isStopping || this.state === 'idle') return;

      let micRms = 0;
      let activeBins = captureBins;

      if (!this.isMicMuted && this.captureAnalyser) {
        this.captureAnalyser.getByteFrequencyData(captureBins);
        const end = Math.min(26, captureBins.length);
        let sum = 0;
        for (let i = 1; i < end; i++) {
          sum += captureBins[i] * captureBins[i];
        }
        micRms = Math.sqrt(sum / Math.max(1, end - 1)) / 255;
      }

      let aiRms = 0;
      if (this.isPlayingAudio && this.playbackAnalyser && playbackBins) {
        this.playbackAnalyser.getByteFrequencyData(playbackBins);
        const end = Math.min(32, playbackBins.length);
        let sum = 0;
        for (let i = 1; i < end; i++) {
          sum += playbackBins[i] * playbackBins[i];
        }
        aiRms = Math.sqrt(sum / Math.max(1, end - 1)) / 255;
        if (aiRms > 0.015) {
          activeBins = playbackBins;
        }
      }

      if (calibrationFrames < 25 && !this.isMicMuted) {
        calibrationFrames++;
        noiseAccum += micRms;
      }

      const half = 12;
      const waveform = [];
      for (let b = half - 1; b >= 0; b--) {
        const idx = 1 + b * 2;
        waveform.push(Math.min(1, (((activeBins[idx] || 0) + (activeBins[idx + 1] || 0)) / 2) / 160));
      }
      for (let b = 0; b < half; b++) {
        const idx = 1 + b * 2;
        waveform.push(Math.min(1, (((activeBins[idx] || 0) + (activeBins[idx + 1] || 0)) / 2) / 160));
      }

      this.emit('audio_level', {
        level: this.isPlayingAudio ? Math.max(aiRms, micRms * 0.4) : micRms,
        waveform,
      });

      this.animFrameId = requestAnimationFrame(tick);
    };

    this.animFrameId = requestAnimationFrame(tick);
  }

  setMicMuted(muted) {
    this.isMicMuted = Boolean(muted);
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = !this.isMicMuted;
      });
    }
    if (this.isMicMuted) {
      this.cancelPendingSilenceReminder();
    }
    if (this.isMicMuted && this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'audio_stream_end' }));
      } catch { }
    }
    if (this.state === 'user_speaking') {
      this.setState('listening');
    }
    this.emit('mic_muted', this.isMicMuted);
    this.syncSilenceReminderTimer();
  }

  cleanupHardwareOnly() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    this.stopAudioPlayback();

    if (this.workletNode) {
      try {
        this.workletNode.port.onmessage = null;
        this.workletNode.disconnect();
      } catch { }
      this.workletNode = null;
    }

    if (this.scriptProcessor) {
      try {
        this.scriptProcessor.onaudioprocess = null;
        this.scriptProcessor.disconnect();
      } catch { }
      this.scriptProcessor = null;
    }

    if (this.captureSource) {
      try {
        this.captureSource.disconnect();
      } catch { }
      this.captureSource = null;
    }

    if (this.mutedSinkGain) {
      try {
        this.mutedSinkGain.disconnect();
      } catch { }
      this.mutedSinkGain = null;
    }

    if (this.workletBlobUrl) {
      try {
        URL.revokeObjectURL(this.workletBlobUrl);
      } catch { }
      this.workletBlobUrl = null;
    }

    if (this.captureContext && this.captureContext.state !== 'closed') {
      try {
        this.captureContext.close();
      } catch { }
      this.captureContext = null;
    }

    if (this.playbackContext && this.playbackContext.state !== 'closed') {
      try {
        this.playbackContext.close();
      } catch { }
      this.playbackContext = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch { }
      });
      this.mediaStream = null;
    }

    this.captureAnalyser = null;
    this.playbackAnalyser = null;
  }

  sendContextUpdate(activeContext) {
    this.activeContext = activeContext;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify({ type: 'context_update', activeContext }));
      return true;
    } catch {
      return false;
    }
  }

  sendToolVerification(payload = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify({ type: 'tool_verification', ...payload }));
      return true;
    } catch {
      return false;
    }
  }

  stopSession({ restarting = false } = {}) {
    this.sessionAttemptId += 1;
    this.isStopping = true;
    if (typeof this.clearThinkingWatchdog === 'function') {
      this.clearThinkingWatchdog();
    }
    if (typeof this.clearPendingGreeting === 'function') {
      this.clearPendingGreeting();
    } else {
      this.pendingGreeting = false;
      if (this.pendingGreetingWatchdog) {
        clearTimeout(this.pendingGreetingWatchdog);
        this.pendingGreetingWatchdog = null;
      }
    }
    if (typeof this.cancelPendingSilenceReminder === 'function') {
      this.cancelPendingSilenceReminder();
    }
    this.silenceReminderPlayed = false;

    if (this.sessionRequestController) {
      try {
        this.sessionRequestController.abort();
      } catch { }
      this.sessionRequestController = null;
    }

    if (this.sessionRenewTimer) {
      clearTimeout(this.sessionRenewTimer);
      this.sessionRenewTimer = null;
    }

    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }

    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
          this.ws.close(1000, 'Session ended by user');
        }
      } catch { }
      this.ws = null;
    }

    this.cleanupHardwareOnly();

    this.sessionToken = null;
    this.sessionExpiresAtMs = 0;
    this.currentUserTranscript = '';
    this.currentAiTranscript = '';
    this.lastFinalizedUserText = '';
    this.inUtterance = false;
    this.speechEnergyFrames = 0;
    this.bargeInFrames = 0;
    this.preRollFrames = [];
    this.detectedConversationLanguage = 'english';

    if (this.state !== 'error') {
      this.setState('idle');
    } else {
      this.state = 'idle';
    }
    if (!restarting) this.emit('session_stopped');
  }
}

export { VoiceAgentEngine };
export const voiceAgentEngine = new VoiceAgentEngine();
