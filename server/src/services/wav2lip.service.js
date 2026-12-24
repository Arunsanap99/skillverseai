import { generateSpeechAudioStream } from './aiInterview.service.js';
import { resolveMuseTalkAvatarId } from './museTalk.service.js';
import { logger } from '../config/logger.js';

// Optional explicit alias map for verified same-identity Colab assets ONLY
// e.g. LIVETALKING_REMOTE_AVATAR_MAP={"ananya-deshmukh":"skillverse-musetalk-fast"}
// Never silently substitute a different persona's face!
const parseRemoteAvatarMap = () => {
  const raw = process.env.LIVETALKING_REMOTE_AVATAR_MAP || '';
  if (!raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const resolveRemoteAvatarId = (personaAvatarId) => {
  const map = parseRemoteAvatarMap();
  return map[personaAvatarId] || personaAvatarId;
};

// Maps sessionid -> { baseUrl, target: 'remote' | 'local', avatarId, createdAt }
const sessionBackendMap = new Map();
const sessionSpeechQueues = new Map();

const inspectIceCandidates = (sdp = '') => {
  const lines = String(sdp || '').split(/\r?\n/).filter((l) => l.startsWith('a=candidate:'));
  const types = { host: 0, srflx: 0, relay: 0 };
  for (const line of lines) {
    if (line.includes(' typ relay')) types.relay += 1;
    else if (line.includes(' typ srflx')) types.srflx += 1;
    else if (line.includes(' typ host')) types.host += 1;
  }
  return {
    totalCandidates: lines.length,
    ...types,
    hasTurnRelay: types.relay > 0,
    natWarning: types.relay === 0 ? 'No TURN relay candidate in answer SDP; UDP media across Cloudflare HTTP tunnel may be blocked by NAT.' : null,
  };
};

const probeEndpoint = async (baseUrl, timeoutMs = 4000, fetchImpl = fetch) => {
  if (!baseUrl) return { configured: false, reachable: false };
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`${baseUrl}/`, { method: 'GET', signal: controller.signal });
    return {
      configured: true,
      url: baseUrl,
      reachable: res.ok,
      statusCode: res.status,
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    return {
      configured: true,
      url: baseUrl,
      reachable: false,
      latencyMs: Date.now() - t0,
      error: err.name === 'AbortError' ? 'timeout' : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
};

const getLocalLiveTalkingUrl = () =>
  String(process.env.LIVETALKING_LOCAL_URL || 'http://127.0.0.1:8010').trim().replace(/\/$/, '');

const getRemoteLiveTalkingUrl = () =>
  String(process.env.LIVETALKING_REMOTE_URL || process.env.LIVETALKING_URL || '').trim().replace(/\/$/, '');

const capabilityCache = new Map();
const CAPABILITY_CACHE_TTL_MS = 60_000;
const CAPABILITY_FAIL_TTL_MS = 15_000;

export const clearCapabilityCache = () => {
  capabilityCache.clear();
};

export const parseExplicitProviderMode = (raw = '') => {
  const mode = String(raw || '').trim().toLowerCase();
  if (mode === 'clip' || mode === 'webrtc') return mode;
  return null;
};

/**
 * Resolves whether an avatar endpoint supports continuous WebRTC (/offer) or clip-only (/lipsync).
 * Precedence: explicit config override -> verified /gradio_api/info endpoint probe -> default webrtc.
 */
export const detectProviderCapability = async (
  baseUrl,
  {
    explicitMode = null,
    fetchImpl = fetch,
    timeoutMs = 4000,
    skipCache = false,
  } = {}
) => {
  const cleanUrl = String(baseUrl || '').trim().replace(/\/$/, '');
  if (!cleanUrl) {
    return { mode: 'none', realtimeWebRTC: false, source: 'unconfigured', endpoints: [] };
  }

  const configuredMode = parseExplicitProviderMode(explicitMode);
  if (configuredMode === 'clip') {
    return { mode: 'clip', realtimeWebRTC: false, source: 'config', endpoints: ['/lipsync'] };
  }
  if (configuredMode === 'webrtc') {
    return { mode: 'webrtc', realtimeWebRTC: true, source: 'config', endpoints: ['/offer'] };
  }

  if (!skipCache) {
    const cached = capabilityCache.get(cleanUrl);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let result;
  try {
    const res = await fetchImpl(`${cleanUrl}/gradio_api/info`, {
      method: 'GET',
      signal: controller.signal,
    });
    const contentType = res.headers?.get?.('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const info = await res.json().catch(() => null);
      const named = info?.named_endpoints && typeof info.named_endpoints === 'object'
        ? Object.keys(info.named_endpoints)
        : [];
      if (named.includes('/lipsync') && !named.includes('/offer')) {
        result = {
          mode: 'clip',
          realtimeWebRTC: false,
          source: 'endpoint_probe',
          endpoints: named,
        };
      } else {
        result = {
          mode: 'webrtc',
          realtimeWebRTC: true,
          source: 'endpoint_probe',
          endpoints: named,
        };
      }
      if (!skipCache) {
        capabilityCache.set(cleanUrl, { value: result, expiresAt: Date.now() + CAPABILITY_CACHE_TTL_MS });
      }
      return result;
    }
    // Non-Gradio server (e.g. direct LiveTalking HTTP server)
    result = { mode: 'webrtc', realtimeWebRTC: true, source: 'fallback_default', endpoints: [] };
    if (!skipCache) {
      capabilityCache.set(cleanUrl, { value: result, expiresAt: Date.now() + CAPABILITY_CACHE_TTL_MS });
    }
    return result;
  } catch (err) {
    result = {
      mode: 'unknown',
      realtimeWebRTC: false,
      source: 'probe_error',
      error: err.name === 'AbortError' ? 'timeout' : err.message,
      endpoints: [],
    };
    if (!skipCache) {
      capabilityCache.set(cleanUrl, { value: result, expiresAt: Date.now() + CAPABILITY_FAIL_TTL_MS });
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
};

export const getLiveTalkingStatus = async (options = {}) => {
  const fetchImpl = options.fetchImpl || fetch;
  const remoteUrl = options.remoteUrl !== undefined ? String(options.remoteUrl || '').trim().replace(/\/$/, '') : getRemoteLiveTalkingUrl();
  const localUrl = options.localUrl !== undefined ? String(options.localUrl || '').trim().replace(/\/$/, '') : getLocalLiveTalkingUrl();
  const remoteExplicitMode = options.remoteMode !== undefined ? options.remoteMode : (process.env.LIVETALKING_REMOTE_MODE || process.env.LIVETALKING_MODE);
  const localExplicitMode = options.localMode !== undefined ? options.localMode : process.env.LIVETALKING_LOCAL_MODE;

  const [remoteRaw, localRaw, remoteCap, localCap] = await Promise.all([
    probeEndpoint(remoteUrl, 4000, fetchImpl),
    probeEndpoint(localUrl, 4000, fetchImpl),
    detectProviderCapability(remoteUrl, { explicitMode: remoteExplicitMode, fetchImpl, skipCache: options.skipCache }),
    detectProviderCapability(localUrl, { explicitMode: localExplicitMode, fetchImpl, skipCache: options.skipCache }),
  ]);

  const remote = {
    ...remoteRaw,
    mode: remoteCap.mode,
    capabilitySource: remoteCap.source,
    endpoints: remoteCap.endpoints,
    realtimeWebRTC: Boolean(remoteRaw.reachable && remoteCap.mode === 'webrtc'),
  };
  const local = {
    ...localRaw,
    mode: localCap.mode,
    capabilitySource: localCap.source,
    endpoints: localCap.endpoints,
    realtimeWebRTC: Boolean(localRaw.reachable && localCap.mode === 'webrtc'),
  };
  const realtimeWebRTC = remote.realtimeWebRTC || local.realtimeWebRTC;
  const remoteClipReady = Boolean(remoteRaw.reachable && remoteCap.mode === 'clip');
  const localClipReady = Boolean(localRaw.reachable && localCap.mode === 'clip');
  const activePriority = remote.realtimeWebRTC
    ? 'remote'
    : local.realtimeWebRTC
      ? 'local'
      : remoteClipReady
        ? 'remote-clip'
        : localClipReady
          ? 'local-clip'
          : 'preview-fallback';
  const livekitConfigured = Boolean(process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET);
  return {
    remote,
    local,
    mode: realtimeWebRTC ? 'webrtc' : (remoteClipReady || localClipReady) ? 'clip' : 'preview-fallback',
    realtimeWebRTC,
    activePriority,
    activeSessions: sessionBackendMap.size,
    livekitConfigured,
    turnConfigured: Boolean(process.env.TURN_URL),
  };
};

const sendOfferTo = async (baseUrl, { sdp, type, avatar }, timeoutMs = 15000, fetchImpl = fetch) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`${baseUrl}/offer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sdp, type, avatar }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.code === -1 || !data?.sdp) {
      throw new Error(data?.msg || `LiveTalking /offer failed (${res.status})`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
};

export const createLiveTalkingOffer = async (
  { sdp, type = 'offer', avatarId = 'ananya-deshmukh', prefer = 'auto' },
  options = {}
) => {
  const fetchImpl = options.fetchImpl || fetch;
  const remoteUrl = options.remoteUrl !== undefined ? String(options.remoteUrl || '').trim().replace(/\/$/, '') : getRemoteLiveTalkingUrl();
  const localUrl = options.localUrl !== undefined ? String(options.localUrl || '').trim().replace(/\/$/, '') : getLocalLiveTalkingUrl();
  const remoteExplicitMode = options.remoteMode !== undefined ? options.remoteMode : (process.env.LIVETALKING_REMOTE_MODE || process.env.LIVETALKING_MODE);
  const localExplicitMode = options.localMode !== undefined ? options.localMode : process.env.LIVETALKING_LOCAL_MODE;
  const localAvatarId = resolveMuseTalkAvatarId(avatarId);
  const attempts = [];
  const targets = [];

  const checkTarget = async (target, baseUrl, avatar, timeoutMs, explicitMode) => {
    if (!baseUrl) return;
    const cap = await detectProviderCapability(baseUrl, {
      explicitMode,
      fetchImpl,
      timeoutMs: Math.min(timeoutMs, 4000),
      skipCache: options.skipCache,
    });
    if (cap.mode === 'clip') {
      attempts.push({
        target,
        url: baseUrl,
        avatar,
        error: `CLIP_MODE_ONLY (${cap.source}): Provider exposes clip-based /lipsync, not WebRTC /offer.`,
      });
      return;
    }
    if (cap.mode === 'unknown') {
      attempts.push({
        target,
        url: baseUrl,
        avatar,
        error: `PROVIDER_UNREACHABLE: Capability check failed (${cap.error || 'unknown'}).`,
      });
      return;
    }
    if (cap.mode === 'webrtc') {
      targets.push({ target, baseUrl, avatar, timeoutMs });
    }
  };

  if (prefer === 'local') {
    await checkTarget('local', localUrl, localAvatarId, 30000, localExplicitMode);
  } else {
    if (remoteUrl && prefer !== 'local') {
      await checkTarget('remote', remoteUrl, resolveRemoteAvatarId(localAvatarId), 15000, remoteExplicitMode);
    }
    if (prefer !== 'remote') {
      await checkTarget('local', localUrl, localAvatarId, 30000, localExplicitMode);
    }
  }

  for (const t of targets) {
    try {
      const t0 = Date.now();
      const data = await sendOfferTo(t.baseUrl, { sdp, type, avatar: t.avatar }, t.timeoutMs, fetchImpl);
      const iceDiagnostics = inspectIceCandidates(data.sdp);
      if (data.sessionid) {
        sessionBackendMap.set(String(data.sessionid), {
          baseUrl: t.baseUrl,
          target: t.target,
          avatarId: t.avatar,
          personaId: localAvatarId,
          createdAt: new Date().toISOString(),
        });
      }
      logger.info(
        {
          provider: t.target,
          baseUrl: t.baseUrl,
          requestedPersonaId: avatarId,
          resolvedAvatarId: t.avatar,
          sessionid: data.sessionid,
          httpStatus: 200,
          latencyMs: Date.now() - t0,
          iceDiagnostics,
        },
        '[LiveTalking] /offer succeeded'
      );
      return {
        ...data,
        backend: t.target,
        endpoint: t.baseUrl,
        avatar: t.avatar,
        personaId: localAvatarId,
        iceDiagnostics,
      };
    } catch (err) {
      logger.warn(
        { provider: t.target, baseUrl: t.baseUrl, resolvedAvatarId: t.avatar, err: err.message },
        '[LiveTalking] /offer attempt failed'
      );
      attempts.push({ target: t.target, url: t.baseUrl, avatar: t.avatar, error: err.message });
    }
  }

  const summary = attempts.map((a) => `${a.target}(${a.avatar}): ${a.error}`).join(' | ');
  throw new Error(`All LiveTalking backends failed (${summary})`);
};

const resolveSessionBackend = (sessionid) => {
  const entry = sessionBackendMap.get(String(sessionid));
  return entry || { baseUrl: getLocalLiveTalkingUrl(), target: 'local' };
};

export const closeLiveTalkingSession = async ({ sessionid }) => {
  if (!sessionid) return { code: 0 };
  const key = String(sessionid);
  const { baseUrl, target } = resolveSessionBackend(key);
  sessionBackendMap.delete(key);
  sessionSpeechQueues.delete(key);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${baseUrl}/close_session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionid: key }),
      signal: controller.signal,
    });
    // Upstream Colab LiveTalking returns 405 for /close_session (not implemented)
    if (res.status === 405) {
      return { code: 0, target, note: 'remote_no_close_session_endpoint' };
    }
    return await res.json().catch(() => ({ code: 0, target }));
  } finally {
    clearTimeout(timer);
  }
};

export const interruptLiveTalking = async ({ sessionid }) => {
  if (!sessionid) return { code: 0 };
  const { baseUrl, target } = resolveSessionBackend(sessionid);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${baseUrl}/interrupt_talk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionid: String(sessionid) }),
      signal: controller.signal,
    });
    return { ...(await res.json().catch(() => ({ code: 0 }))), target };
  } finally {
    clearTimeout(timer);
  }
};

export const streamGeminiVoiceToLiveTalking = async ({
  sessionid,
  text,
  voice = 'alloy',
  geminiVoice = null,
  interrupt = false,
}) => {
  if (!sessionid) throw new Error('sessionid is required');
  if (!text || !String(text).trim()) throw new Error('text is required');

  const key = String(sessionid);
  const { baseUrl, target } = resolveSessionBackend(key);

  const runTask = async () => {
    logger.info({ sessionid: key, target, geminiVoice, voice, interrupt, textLen: String(text).length }, '[LiveTalking] speak request received');
    if (interrupt) {
      await interruptLiveTalking({ sessionid: key }).catch(() => {});
    }

    const tStart = Date.now();
    const audioBuffer = await generateSpeechAudioStream({ text, voice, geminiVoice });
    if (!audioBuffer || !audioBuffer.length) {
      throw new Error('TTS audio generation failed');
    }

    const isWav = audioBuffer.length >= 4 && audioBuffer.subarray(0, 4).toString('ascii') === 'RIFF';
    const ext = isWav ? 'wav' : 'mp3';
    const mime = isWav ? 'audio/wav' : 'audio/mpeg';
    let durationMs = 0;
    if (isWav && audioBuffer.length > 44) {
      const byteRate = audioBuffer.readUInt32LE(28) || 48000;
      durationMs = Math.round(((audioBuffer.length - 44) / byteRate) * 1000);
    }

    const form = new FormData();
    form.append('sessionid', key);
    form.append('file', new Blob([audioBuffer], { type: mime }), `speech.${ext}`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch(`${baseUrl}/humanaudio`, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || (data?.code !== undefined && data.code !== 0)) {
        throw new Error(data?.msg || `LiveTalking /humanaudio failed (${res.status})`);
      }
      const totalMs = Date.now() - tStart;
      logger.info({ sessionid: key, target, audioBytes: audioBuffer.length, ext, totalMs }, '[LiveTalking] Synced clean audio + /humanaudio');
      return {
        code: 0,
        mode: 'synced_clean_audio',
        backend: target,
        audioBytes: audioBuffer.length,
        durationMs,
        ext,
        mimeType: mime,
        audioBase64: audioBuffer.toString('base64'),
        totalMs,
      };
    } finally {
      clearTimeout(timer);
    }
  };

  const prev = interrupt ? Promise.resolve() : (sessionSpeechQueues.get(key) || Promise.resolve());
  const next = prev.catch(() => {}).then(runTask);
  sessionSpeechQueues.set(key, next);
  return next;
};
