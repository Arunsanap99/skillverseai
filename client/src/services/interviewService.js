import { alignReceivers } from '../utils/followStreamSpeech';
import { api } from './api';
import { env } from '../config/env';
import { auth } from './firebase';
import { interviewDatasetService } from './interviewDatasetService';

export const interviewService = {
  /**
   * Fetch universal technology roles
   */
  async getRoles() {
    try {
      const response = await api.get('/interviews/roles');
      return response.data;
    } catch (error) {
      console.warn('Using fallback for technology roles:', error);
      return null;
    }
  },

  /**
   * Fetch student personalized learning profile & question history
   */
  async getStudentProfile(studentId = '') {
    try {
      const response = await api.get(`/interviews/student-profile/${studentId}`);
      return response.data;
    } catch (error) {
      console.warn('Using fallback for student profile:', error);
      return null;
    }
  },

  /**
   * Fetch company interview blueprints (legacy fallback)
   */
  async getBlueprints() {
    try {
      const response = await api.get('/interviews/blueprints');
      return response.data;
    } catch (error) {
      console.warn('Using client-side fallback for blueprints:', error);
      return null;
    }
  },

  /**
   * Fetch curated interview questions bank
   */
  async getQuestionsBank(params = {}) {
    try {
      const response = await api.get('/interviews/questions', { params });
      return response.data;
    } catch (error) {
      console.warn('Using client-side fallback for questions bank:', error);
      return null;
    }
  },

  /**
   * Get candidate LiveKit room token
   */
  async getLiveKitToken({ roomName, participantName, participantId }) {
    try {
      const response = await api.post('/interviews/token', {
        roomName,
        participantName,
        participantId,
      });
      return response.data;
    } catch (error) {
      console.warn('Failed to obtain server LiveKit token, using fallback:', error);
      return {
        token: null,
        url: env.livekit.url,
        roomName,
      };
    }
  },

  /**
   * Configure and generate interview questions
   */
  async createSession(config = {}) {
    // Clean and sanitize payload to guarantee no circular references or DOM event objects
    const currentUid = auth?.currentUser?.uid;
    const safePayload = {
      track: typeof config.track === 'string' ? config.track : 'role',
      role: typeof config.role === 'string' ? config.role : 'software-developer',
      roleTitle: typeof config.roleTitle === 'string' ? config.roleTitle : 'Software Developer',
      technology:
        typeof config.technology === 'string'
          ? config.technology
          : Array.isArray(config.selectedTechnologies) && config.selectedTechnologies.length > 0
          ? config.selectedTechnologies.join(', ')
          : 'Software Engineering',
      fresherOrExperienced: typeof config.fresherOrExperienced === 'string' ? config.fresherOrExperienced : 'experienced',
      experienceLevel: typeof config.experienceLevel === 'string' ? config.experienceLevel : '1-3 years',
      interviewType: typeof config.interviewType === 'string' ? config.interviewType : 'Technical',
      questionSource: config.questionSource === 'ai-generated' ? 'ai-generated' : 'question-bank',
      difficulty: typeof config.difficulty === 'string' ? config.difficulty : 'Medium',
      language: typeof config.language === 'string' ? config.language : 'English',
      duration: typeof config.duration === 'number' ? config.duration : 30,
      codingRound: Boolean(config.codingRound),
      adaptiveFollowUps: config.adaptiveFollowUps !== false,
      personaId:
        typeof config.interviewerId === 'string'
          ? config.interviewerId
          : typeof config.interviewerPersona === 'string'
          ? config.interviewerPersona
          : 'ananya-deshmukh',
      videoEnabled: Boolean(config.videoEnabled),
      visualCoachingEnabled: config.visualCoachingEnabled !== false,
      jobDescription: typeof config.jobDescription === 'string' ? config.jobDescription : '',
      resumeFileName: typeof config.resumeFileName === 'string' ? config.resumeFileName : '',
      resumeText: typeof config.resumeText === 'string' ? config.resumeText : '',
      selectedTechnologies: Array.isArray(config.selectedTechnologies) ? config.selectedTechnologies : [],
      selectedCoreSubjects: Array.isArray(config.selectedCoreSubjects) ? config.selectedCoreSubjects : [],
      hrRounds: Array.isArray(config.hrRounds) ? config.hrRounds : [],
      studentId: currentUid || (typeof config.studentId === 'string' ? config.studentId : 'guest'),
    };

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await api.post('/interviews/session', safePayload, { timeout: 60000 });
        const sessionPlan = response?.data?.data || response?.data;
        if (sessionPlan && Array.isArray(sessionPlan.questions) && sessionPlan.questions.length > 0) {
          return sessionPlan;
        }
      } catch (_) {
        // Retry once on transient connection/reload interruption before fallback
      }
    }
    const datasetQuestions = await interviewDatasetService.getQuestions({ ...safePayload, count: 10 });
    return generateClientSessionPlan(safePayload, datasetQuestions);
  },

  /**
   * Restore an existing interview session by ID (for reconnection recovery)
   */
  async getSession(interviewId) {
    if (!interviewId) return null;
    try {
      const response = await api.get(`/interviews/session/${encodeURIComponent(interviewId)}`);
      return response.data?.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Send candidate answer to AI interviewer for real-time response
   */
  async processTurn(payload) {
    try {
      const currentUid = auth?.currentUser?.uid;
      const response = await api.post('/interviews/chat', {
        ...payload,
        userId: payload?.userId || currentUid || 'guest',
      });
      return response.data?.data || response.data;
    } catch (error) {
      console.warn('Error in interview turn, using local conversational fallback:', error);
      return {
        interviewerSpokenText: 'Thank you for your explanation. Let us move forward to the next consideration.',
        shouldAdvanceToNextQuestion: true,
      };
    }
  },

  _speechPrefetchMap: new Map(),

  prefetchSpeechAudio(text, voice = 'alloy', geminiVoice = null) {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const key = `${voice || ''}:${geminiVoice || ''}:${clean.slice(0, 1500)}`;
    if (this._speechPrefetchMap.has(key)) return this._speechPrefetchMap.get(key);
    const p = this.getSpeechAudio(clean, voice, geminiVoice).catch(() => null);
    this._speechPrefetchMap.set(key, p);
    if (this._speechPrefetchMap.size > 6) {
      const oldestKey = this._speechPrefetchMap.keys().next().value;
      this._speechPrefetchMap.delete(oldestKey);
    }
    return p;
  },

  consumePrefetchedSpeechAudio(text, voice = 'alloy', geminiVoice = null) {
    const clean = String(text || '').trim();
    const key = `${voice || ''}:${geminiVoice || ''}:${clean.slice(0, 1500)}`;
    const p = this._speechPrefetchMap.get(key);
    if (p) {
      this._speechPrefetchMap.delete(key);
      return p;
    }
    return null;
  },

  /**
   * Fetch natural speech audio from Fish Audio TTS (with fast 2.2s timeout + 60s circuit-breaker cooldown)
   */
  async getSpeechAudio(text, voice = 'alloy', geminiVoice = null) {
    if (this._ttsCooldownUntil && Date.now() < this._ttsCooldownUntil) {
      return null;
    }
    const fetchWithTimeout = async (url, options, timeoutMs = 25000) => {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        return await fetch(url, { ...options, ...(ctrl ? { signal: ctrl.signal } : {}) });
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    try {
      const baseURL = env.api.baseURL;
      const makeHeaders = async (forceRefresh = false) => {
        const headers = { 'Content-Type': 'application/json' };
        if (typeof auth?.authStateReady === 'function' && !auth.currentUser) {
          await Promise.race([auth.authStateReady().catch(() => {}), new Promise((r) => setTimeout(r, 800))]);
        }
        if (auth?.currentUser) {
          try {
            const token = await auth.currentUser.getIdToken(forceRefresh);
            if (token) headers.Authorization = `Bearer ${token}`;
          } catch (_) {}
        }
        return headers;
      };

      const body = JSON.stringify({ text, voice, geminiVoice });
      let response = await fetchWithTimeout(`${baseURL}/interviews/tts`, {
        method: 'POST',
        headers: await makeHeaders(false),
        body,
      });

      // Retry once with a refreshed Firebase ID token if expired (401)
      if (response.status === 401 && auth?.currentUser) {
        response = await fetchWithTimeout(`${baseURL}/interviews/tts`, {
          method: 'POST',
          headers: await makeHeaders(true),
          body,
        });
      }

      if (response.ok) {
        this._ttsCooldownUntil = 0;
        const blob = await response.blob();
        if (blob && blob.size > 0) return URL.createObjectURL(blob);
      }
      this._ttsCooldownUntil = Date.now() + 4000;
    } catch (error) {
      this._ttsCooldownUntil = Date.now() + 4000;
      console.warn('Backend TTS endpoint unavailable, using instant fallback:', error?.message || error);
    }

    // All TTS synthesis is proxied server-side via /api/v1/interviews/tts to keep provider keys private.
    return null;
  },

  /**
   * Fetch interviewer metadata & cached preview video URLs from Firebase-backed API
   */
  async getInterviewerPersonas() {
    try {
      const response = await api.get('/interviews/personas', { timeout: 4000 });
      return response.data?.data || [];
    } catch {
      return [];
    }
  },

  /**
   * Check MuseTalk GPU avatar service availability
   */
  async getAvatarStatus() {
    try {
      const response = await api.get('/interviews/avatar/status', { timeout: 3000 });
      return response.data?.data || { available: false, status: 'offline' };
    } catch {
      return { available: false, status: 'offline' };
    }
  },

  /**
   * Request audio-synchronized MuseTalk lip-sync video for an AI interviewer turn.
   * Returns { mode: 'musetalk' | 'voice-only', videoUrl, audioUrl, telemetry, reason }.
   */
  async renderAvatarTurn({ avatarId = 'ananya-deshmukh', text, voice, geminiVoice, audioBase64, audioFormat = 'mp3', fps = 25 }) {
    try {
      const response = await api.post(
        '/interviews/avatar/render',
        { avatarId, text, voice, geminiVoice, audioBase64, audioFormat, fps },
        { timeout: 155000 }
      );
      const data = response.data?.data || {};
      const toBlobUrl = (b64, mime) => {
        if (!b64) return null;
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], { type: mime }));
      };

      const videoUrl = data.videoBase64 ? toBlobUrl(data.videoBase64, data.mimeType || 'video/mp4') : null;
      const audioUrl = data.audioBase64 ? toBlobUrl(data.audioBase64, data.audioMimeType || 'audio/mpeg') : null;

      return {
        mode: data.mode || (videoUrl ? 'musetalk' : 'voice-only'),
        avatarId: data.avatarId || avatarId,
        videoUrl,
        audioUrl,
        telemetry: data.telemetry || null,
        reason: data.reason || null,
      };
    } catch (err) {
      return {
        mode: 'voice-only',
        avatarId,
        videoUrl: null,
        audioUrl: null,
        telemetry: null,
        reason: err?.message || 'Avatar service unreachable',
      };
    }
  },

  async connectLiveTalkingWebRTC({ avatarId = 'ananya-deshmukh', onStream } = {}) {
    if (typeof RTCPeerConnection === 'undefined') return null;
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    const remoteStream = new MediaStream();
    pc.addTransceiver('video', { direction: 'recvonly' });
    pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.ontrack = (evt) => {
      if (evt.track) {
        remoteStream.addTrack(evt.track);
        if (remoteStream.getVideoTracks().length > 0) {
          onStream?.(remoteStream);
        }
      }
    };
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    if (pc.iceGatheringState !== 'complete') {
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          pc.removeEventListener('icegatheringstatechange', onState);
          resolve();
        }, 700);
        const onState = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(timer);
            pc.removeEventListener('icegatheringstatechange', onState);
            resolve();
          }
        };
        pc.addEventListener('icegatheringstatechange', onState);
      });
    }
    pc.oniceconnectionstatechange = () => {
      console.info('[Wav2LipPipeline] ICE connection state:', pc.iceConnectionState);
    };
    let res;
    try {
      res = await api.post('/interviews/livetalking/offer', {
        sdp: pc.localDescription.sdp,
        type: pc.localDescription.type,
        avatarId,
      }, { timeout: 35000 });
    } catch (apiErr) {
      pc.close();
      const serverMsg = apiErr?.response?.data?.error?.message || apiErr?.response?.data?.msg || apiErr?.message || 'LiveTalking /offer request failed';
      throw new Error(serverMsg);
    }
    const payload = res?.data?.data || res?.data;
    const sdp = typeof payload?.sdp === 'string' ? payload.sdp : '';
    const type = payload?.type || 'answer';
    const sessionid = payload?.sessionid !== undefined && payload?.sessionid !== null ? String(payload.sessionid).trim() : '';
    if (!sdp || type !== 'answer' || !sessionid) {
      pc.close();
      throw new Error(payload?.msg || res?.data?.error?.message || `Invalid LiveTalking WebRTC answer (missing sdp/type/sessionid)`);
    }
    console.info('[Wav2LipPipeline] WebRTC answer accepted', { sessionid, type });
    const closeUrl = `${env.api.baseURL}/interviews/livetalking/close`;
    let stopAlignment;
    const cleanupSession = () => {
      stopAlignment?.();
      try { pc.close(); } catch (_) {}
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', cleanupSession);
        window.removeEventListener('beforeunload', cleanupSession);
      }
      try {
        fetch(closeUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionid }),
          keepalive: true,
        }).catch(() => {});
      } catch (_) {}
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', cleanupSession);
      window.addEventListener('beforeunload', cleanupSession);
    }
    try {
      let highBitrateSdp = sdp.includes('b=AS:')
        ? sdp
        : sdp.replace(/(m=video [^\r\n]+\r\n(?:c=[^\r\n]+\r\n)?)/, '$1b=AS:5000\r\n');
      if (!highBitrateSdp.includes('x-google-min-bitrate')) {
        highBitrateSdp = highBitrateSdp.replace(
          /(a=fmtp:\d+ [^\r\n]+)/g,
          '$1;x-google-min-bitrate=3000;x-google-start-bitrate=4000;x-google-max-bitrate=6000'
        );
      }
      await pc.setRemoteDescription(new RTCSessionDescription({ type, sdp: highBitrateSdp }));
    } catch (sdpErr) {
      cleanupSession();
      throw sdpErr;
    }
    if (
      (pc.iceConnectionState !== 'connected' && pc.iceConnectionState !== 'completed') ||
      remoteStream.getVideoTracks().length === 0
    ) {
      await new Promise((resolve) => {
        const checkReady = () => {
          const iceOk = pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed';
          const trackOk = remoteStream.getVideoTracks().length > 0;
          if (iceOk && trackOk) {
            clearTimeout(iceTimer);
            pc.removeEventListener('iceconnectionstatechange', checkReady);
            pc.removeEventListener('track', checkReady);
            // Allow 80ms for initial H.264 keyframe delivery before greeting starts
            setTimeout(resolve, 80);
          } else if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
            clearTimeout(iceTimer);
            pc.removeEventListener('iceconnectionstatechange', checkReady);
            pc.removeEventListener('track', checkReady);
            cleanupSession();
            resolve();
          }
        };
        const iceTimer = setTimeout(() => {
          pc.removeEventListener('iceconnectionstatechange', checkReady);
          pc.removeEventListener('track', checkReady);
          resolve();
        }, 4500);
        pc.addEventListener('iceconnectionstatechange', checkReady);
        pc.addEventListener('track', checkReady);
        checkReady();
      });
    }
    stopAlignment = alignReceivers(pc);
    return {
      pc,
      sessionid,
      stream: remoteStream,
      close: cleanupSession,
    };
  },

  async speakLiveTalking({ sessionid, text, voice, geminiVoice, interrupt = true }) {
    const res = await api.post(
      '/interviews/livetalking/speak',
      {
        sessionid,
        text,
        voice,
        geminiVoice,
        interrupt,
      },
      { timeout: 45000 }
    );
    return res?.data?.data || res?.data;
  },

  async interruptLiveTalking({ sessionid }) {
    if (!sessionid) return null;
    return api.post('/interviews/livetalking/interrupt', { sessionid }).catch(() => null);
  },

  /**
   * Evaluate code in Monaco editor
   */
  async evaluateCode(payload) {
    try {
      const response = await api.post('/interviews/evaluate-code', payload);
      return response.data;
    } catch (error) {
      console.error('Error evaluating code:', error);
      throw error;
    }
  },

  /**
   * Finalize interview and generate comprehensive report
   */
  async finalizeEvaluation(payload) {
    try {
      const response = await api.post('/interviews/evaluate', payload);
      const data = response?.data?.data || response?.data || {};
      return {
        ...data,
        interviewId: payload.interviewId,
        config: payload.config,
        questions: payload.questions || [],
        transcripts: payload.transcripts || [],
        codeSubmissions: payload.codeSubmissions || [],
        durationMinutes: Math.max(1, Math.round((payload.durationSeconds || 1200) / 60)),
        completedAt: data.completedAt || new Date().toISOString(),
      };
    } catch (error) {
      console.warn('API evaluation unavailable, storing verified Q&A session record:', error);
      const clientReport = generateClientEvaluationReport(payload);
      return {
        ...clientReport,
        questions: payload.questions || [],
        transcripts: payload.transcripts || [],
        codeSubmissions: payload.codeSubmissions || [],
      };
    }
  },

  /**
   * Fetch candidate interview history
   */
  async getUserHistory() {
    try {
      const response = await api.get('/interviews/history');
      if (Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    } catch (error) {
      console.warn('Notice: No backend history records found:', error?.message || error);
      return [];
    }
  },

  /**
   * Get 26 Repositories dataset summary
   */
  async getDatasetsSummary() {
    try {
      const response = await api.get('/interviews/admin/datasets');
      return response.data;
    } catch (error) {
      console.warn('Error fetching datasets summary:', error);
      return null;
    }
  },

  /**
   * Trigger controlled repository ingestion
   */
  async triggerRepoIngestion() {
    try {
      const response = await api.post('/interviews/admin/import');
      return response.data;
    } catch (error) {
      console.error('Error triggering repository ingestion:', error);
      throw error;
    }
  },

  /**
   * Get 16 Roles Universal Taxonomy
   */
  async getUniversalTaxonomy() {
    try {
      const response = await api.get('/admin/knowledge/taxonomy');
      return response.data;
    } catch (error) {
      console.warn('Error fetching universal taxonomy:', error);
      return null;
    }
  },

  /**
   * Get 10 Target Knowledge Sources Catalog
   */
  async getKnowledgeSources() {
    try {
      const response = await api.get('/admin/knowledge/sources');
      return response.data;
    } catch (error) {
      console.warn('Error fetching knowledge sources:', error);
      return null;
    }
  },

  /**
   * Trigger Universal 16 Roles Ingestion Pipeline
   */
  async runUniversalIngestion() {
    try {
      const response = await api.post('/admin/knowledge/ingest');
      return response.data;
    } catch (error) {
      console.error('Error running universal ingestion:', error);
      throw error;
    }
  },

  /**
   * Export Universal Dataset as JSON or CSV
   */
  async exportKnowledgeDataset(format = 'json') {
    try {
      const response = await api.get(`/admin/knowledge/export?format=${format}`, {
        responseType: format === 'csv' ? 'blob' : 'json',
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting dataset:', error);
      throw error;
    }
  },

  /**
   * Batch Sync Knowledge Base to Firestore
   */
  async syncKnowledgeToFirestore() {
    try {
      const response = await api.post('/admin/knowledge/sync-firestore');
      return response.data;
    } catch (error) {
      console.error('Error syncing to Firestore:', error);
      throw error;
    }
  },

  /**
   * Fetch Gemini SFT & AI Training Engine Status
   */
  async getModelTrainingStatus() {
    try {
      const response = await api.get('/interviews/model-status');
      return response.data;
    } catch (error) {
      console.warn('Error fetching model training status:', error);
      return null;
    }
  },

  /**
   * Export or download SFT JSONL dataset
   */
  async exportSFTDataset(split = 'train') {
    try {
      const baseURL = env.api.baseURL;
      const url = `${baseURL}/interviews/export-sft-dataset?split=${split}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `gemini_finetune_${split}.jsonl`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
      return true;
    } catch (error) {
      console.error('Error exporting dataset:', error);
      throw error;
    }
  },

  /**
   * Run live Gemini model benchmark evaluation test
   */
  async runBenchmarkTest(payload = {}) {
    try {
      const response = await api.post('/interviews/benchmark-test', payload);
      return response.data;
    } catch (error) {
      console.error('Error running benchmark test:', error);
      throw error;
    }
  },
};

export const generateClientSessionPlan = (config = {}, questions = []) => {
  return {
    interviewId: `intv_${Date.now()}`,
    interviewerIntro: '',
    config,
    questions: Array.isArray(questions) ? questions : [],
  };
};

export const generateClientEvaluationReport = ({
  interviewId,
  config,
  questions = [],
  transcripts = [],
  codeSubmissions = [],
  durationSeconds = 1200,
  candidateName = 'Candidate',
}) => {
  return {
    interviewId: interviewId || `intv_${Date.now()}`,
    candidateName,
    completedAt: new Date().toISOString(),
    durationMinutes: Math.max(1, Math.round((durationSeconds || 1200) / 60)),
    config,
    questions,
    transcripts,
    codeSubmissions,
    evaluationProvider: 'session-record',
  };
};

