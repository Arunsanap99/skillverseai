import { generateSpeechAudioStream } from './aiInterview.service.js';
import { resolveMuseTalkAvatarId } from './museTalk.service.js';
import { logger } from '../config/logger.js';

const LIVETALKING_URL = (process.env.LIVETALKING_URL || 'http://127.0.0.1:8010').replace(/\/$/, '');

export const createLiveTalkingOffer = async ({ sdp, type = 'offer', avatarId = 'ananya-deshmukh' }) => {
  const resolvedAvatar = resolveMuseTalkAvatarId(avatarId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch(`${LIVETALKING_URL}/offer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sdp, type, avatar: resolvedAvatar }),
      signal: controller.signal,
    });
    const data = await res.json();
    if (!res.ok || data?.code === -1 || !data?.sdp) {
      throw new Error(data?.msg || `LiveTalking /offer failed (${res.status})`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
};

export const closeLiveTalkingSession = async ({ sessionid }) => {
  if (!sessionid) return { code: 0 };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${LIVETALKING_URL}/close_session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionid }),
      signal: controller.signal,
    });
    return await res.json().catch(() => ({ code: 0 }));
  } finally {
    clearTimeout(timer);
  }
};

export const interruptLiveTalking = async ({ sessionid }) => {
  if (!sessionid) return { code: 0 };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${LIVETALKING_URL}/interrupt_talk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionid }),
      signal: controller.signal,
    });
    return await res.json().catch(() => ({ code: 0 }));
  } finally {
    clearTimeout(timer);
  }
};

const sessionSpeechQueues = new Map();

export const streamGeminiVoiceToLiveTalking = async ({
  sessionid,
  text,
  voice = 'alloy',
  geminiVoice = null,
  interrupt = false,
}) => {
  if (!sessionid) throw new Error('sessionid is required');
  if (!text || !String(text).trim()) throw new Error('text is required');

  const runTask = async () => {
    logger.info({ sessionid, geminiVoice, voice, interrupt, textLen: String(text).length }, '[Wav2Lip] speak request received');
    if (interrupt) {
      await interruptLiveTalking({ sessionid }).catch(() => {});
    }

    const tStart = Date.now();
    // Generate lossless 24kHz Gemini Live WAV once, push to LiveTalking /humanaudio for lip-sync,
    // and return base64 WAV to Chrome so voice playback is 100% immune to WebRTC video encode jitter.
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
    form.append('sessionid', String(sessionid));
    form.append('file', new Blob([audioBuffer], { type: mime }), `speech.${ext}`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch(`${LIVETALKING_URL}/humanaudio`, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || (data?.code !== undefined && data.code !== 0)) {
        throw new Error(data?.msg || `LiveTalking /humanaudio failed (${res.status})`);
      }
      const totalMs = Date.now() - tStart;
      logger.info({ sessionid, audioBytes: audioBuffer.length, ext, totalMs }, '[Wav2Lip] Synced clean audio + /humanaudio');
      return {
        code: 0,
        mode: 'synced_clean_audio',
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

  // Sequential speech queue per interview session (interrupt bypasses wait)
  const prev = interrupt ? Promise.resolve() : (sessionSpeechQueues.get(sessionid) || Promise.resolve());
  const next = prev.catch(() => {}).then(runTask);
  sessionSpeechQueues.set(sessionid, next);
  return next;
};
