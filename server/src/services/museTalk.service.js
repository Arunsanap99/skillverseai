import { logger } from '../config/logger.js';
import { generateSpeechAudioStream } from './aiInterview.service.js';

const MUSETALK_SERVICE_URL = (process.env.MUSETALK_SERVICE_URL || 'http://127.0.0.1:5055').replace(/\/$/, '');

const AVATAR_VOICE_MAP = {
  'ananya-deshmukh': { avatarId: 'ananya-deshmukh', ttsVoice: 'nova', geminiVoice: 'Aoede' },
  'rajesh-kulkarni': { avatarId: 'rajesh-kulkarni', ttsVoice: 'onyx', geminiVoice: 'Charon' },
  'arjun-mehta': { avatarId: 'arjun-mehta', ttsVoice: 'echo', geminiVoice: 'Puck' },
  'kavya-nair': { avatarId: 'kavya-nair', ttsVoice: 'shimmer', geminiVoice: 'Kore' },
  'vikram-rao': { avatarId: 'vikram-rao', ttsVoice: 'alloy', geminiVoice: 'Orus' },
  'meera-iyer': { avatarId: 'meera-iyer', ttsVoice: 'nova', geminiVoice: 'Leda' },
  'rohan-verma': { avatarId: 'rohan-verma', ttsVoice: 'onyx', geminiVoice: 'Fenrir' },
  'priya-sharma': { avatarId: 'priya-sharma', ttsVoice: 'shimmer', geminiVoice: 'Zephyr' },
  'neha-kapoor': { avatarId: 'neha-kapoor', ttsVoice: 'fable', geminiVoice: 'Autonoe' },
  'siddharth-joshi': { avatarId: 'siddharth-joshi', ttsVoice: 'echo', geminiVoice: 'Enceladus' },
  'divya-menon': { avatarId: 'divya-menon', ttsVoice: 'nova', geminiVoice: 'Callirrhoe' },
  'shreya-bhatt': { avatarId: 'shreya-bhatt', ttsVoice: 'shimmer', geminiVoice: 'Laomedeia' },
  'kabir-malhotra': { avatarId: 'kabir-malhotra', ttsVoice: 'onyx', geminiVoice: 'Iapetus' },
  'aditya-varma': { avatarId: 'aditya-varma', ttsVoice: 'echo', geminiVoice: 'Umbriel' },
  'sunita-desai': { avatarId: 'sunita-desai', ttsVoice: 'nova', geminiVoice: 'Sulafat' },
  'radhika-sen': { avatarId: 'radhika-sen', ttsVoice: 'fable', geminiVoice: 'Vindemiatrix' },
  'nikhil-chawla': { avatarId: 'nikhil-chawla', ttsVoice: 'alloy', geminiVoice: 'Achird' },
  'pooja-agarwal': { avatarId: 'pooja-agarwal', ttsVoice: 'shimmer', geminiVoice: 'Pulcherrima' },
  'sanjay-nambiar': { avatarId: 'sanjay-nambiar', ttsVoice: 'onyx', geminiVoice: 'Rasalgethi' },
  'manish-tiwari': { avatarId: 'manish-tiwari', ttsVoice: 'echo', geminiVoice: 'Schedar' },
  'alex-morgan': { avatarId: 'alex-morgan', ttsVoice: 'onyx', geminiVoice: 'Alnilam' },
  'sophia-bennett': { avatarId: 'sophia-bennett', ttsVoice: 'nova', geminiVoice: 'Despina' },
};

export const resolveMuseTalkAvatarId = (rawId = 'ananya-deshmukh') => {
  const clean = String(rawId || 'ananya-deshmukh').trim().toLowerCase();
  if (AVATAR_VOICE_MAP[clean]) return clean;
  if (clean.includes('rajesh') || clean.includes('alex') || clean.includes('marcus')) return 'rajesh-kulkarni';
  if (clean.includes('arjun') || clean.includes('aarav')) return 'arjun-mehta';
  if (clean.includes('kavya')) return 'kavya-nair';
  if (clean.includes('vikram')) return 'vikram-rao';
  if (clean.includes('meera')) return 'meera-iyer';
  if (clean.includes('rohan')) return 'rohan-verma';
  if (clean.includes('priya')) return 'priya-sharma';
  if (clean.includes('neha')) return 'neha-kapoor';
  if (clean.includes('siddharth')) return 'siddharth-joshi';
  if (clean.includes('divya')) return 'divya-menon';
  if (clean.includes('shreya')) return 'shreya-bhatt';
  if (clean.includes('kabir')) return 'kabir-malhotra';
  if (clean.includes('aditya')) return 'aditya-varma';
  if (clean.includes('sunita')) return 'sunita-desai';
  if (clean.includes('radhika')) return 'radhika-sen';
  if (clean.includes('nikhil')) return 'nikhil-chawla';
  if (clean.includes('pooja')) return 'pooja-agarwal';
  if (clean.includes('sanjay')) return 'sanjay-nambiar';
  if (clean.includes('manish')) return 'manish-tiwari';
  return 'ananya-deshmukh';
};

export const getMuseTalkHealth = async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(`${MUSETALK_SERVICE_URL}/health`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      return { available: false, status: 'unhealthy', statusCode: res.status };
    }
    const data = await res.json();
    return {
      available: data?.status === 'ready',
      ...data,
    };
  } catch (err) {
    return {
      available: false,
      status: 'offline',
      reason: err.name === 'AbortError' ? 'MuseTalk health check timed out' : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
};

export const renderMuseTalkAvatarTurn = async ({
  avatarId = 'ananya-deshmukh',
  text = '',
  voice,
  geminiVoice,
  audioBase64,
  audioFormat = 'mp3',
  fps = 25,
}) => {
  const resolvedAvatarId = resolveMuseTalkAvatarId(avatarId);
  const voiceProfile = AVATAR_VOICE_MAP[resolvedAvatarId] || AVATAR_VOICE_MAP['ananya-deshmukh'];

  let resolvedAudioB64 = audioBase64 || null;
  let resolvedFormat = audioFormat || 'mp3';

  if (!resolvedAudioB64) {
    if (!text || !text.trim()) {
      throw new Error('Either text or audioBase64 is required for avatar rendering.');
    }
    try {
      const audioBuffer = await generateSpeechAudioStream({
        text: text.trim(),
        voice: voice || voiceProfile.ttsVoice,
        geminiVoice: geminiVoice || voiceProfile.geminiVoice,
      });
      resolvedAudioB64 = audioBuffer.toString('base64');
      // Detect WAV RIFF header vs MP3
      resolvedFormat = audioBuffer.slice(0, 4).toString('ascii') === 'RIFF' ? 'wav' : 'mp3';
    } catch (ttsErr) {
      logger.warn({ err: ttsErr.message }, 'Server TTS unavailable for MuseTalk turn');
      return {
        mode: 'voice-only',
        avatarId: resolvedAvatarId,
        audioBase64: null,
        audioMimeType: null,
        reason: ttsErr.message || 'Server TTS unavailable; using browser voice fallback.',
      };
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 150000);

  try {
    const res = await fetch(`${MUSETALK_SERVICE_URL}/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        avatar_id: resolvedAvatarId,
        audio_base64: resolvedAudioB64,
        audio_format: resolvedFormat,
        fps,
        batch_size: 6,
        output_width: 1280,
        output_height: 720,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`MuseTalk service error (${res.status}): ${errText.slice(0, 200)}`);
    }

    const payload = await res.json();
    return {
      mode: 'musetalk',
      avatarId: resolvedAvatarId,
      videoBase64: payload.video_base64,
      mimeType: payload.mime_type || 'video/mp4',
      audioBase64: resolvedAudioB64,
      audioMimeType: resolvedFormat === 'wav' ? 'audio/wav' : 'audio/mpeg',
      telemetry: payload.telemetry || null,
    };
  } catch (err) {
    logger.warn({ err: err.message, avatarId: resolvedAvatarId }, 'MuseTalk render failed; falling back to voice-only');
    return {
      mode: 'voice-only',
      avatarId: resolvedAvatarId,
      audioBase64: resolvedAudioB64,
      audioMimeType: resolvedFormat === 'wav' ? 'audio/wav' : 'audio/mpeg',
      reason: err.name === 'AbortError' ? 'MuseTalk render timed out' : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
};
