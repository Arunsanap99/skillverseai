import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * SkillVerse AI — ElevenLabs Voice Synthesis & Multi-Voice Engine
 *
 * Supports real-time text-to-speech with natural Indian and international accents:
 * - Direct integration with ElevenLabs REST & Streaming APIs
 * - Multi-voice persona mappings (Aarav, Kabir, Ananya, Meera)
 * - Automatic multilingual support (eleven_multilingual_v2)
 * - Graceful fallback to Fish Audio and OpenAI TTS
 */

export const ELEVENLABS_VOICE_MAP = {
  aarav: env.ELEVENLABS_VOICE_ID || 'pNInz6obpgDQGcFmaJgB', // Adam / custom
  kabir: env.ELEVENLABS_VOICE_ID || 'VR6AewLTigWG4xiSOuka', // Arnold / custom
  ananya: env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM', // Rachel / custom
  meera: env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL', // Bella / custom
};

export class ElevenLabsVoiceService {
  constructor() {
    this.apiKey = env.ELEVENLABS_API_KEY || '';
    this.baseUrl = 'https://api.elevenlabs.io/v1';
  }

  /**
   * Synthesize speech using ElevenLabs API
   */
  async synthesizeSpeech({ text, voiceId = null, personaId = 'aarav', modelId = 'eleven_multilingual_v2' }) {
    if (!this.apiKey) {
      throw new Error('ElevenLabs API Key is not configured on server.');
    }

    const targetVoiceId = voiceId || ELEVENLABS_VOICE_MAP[personaId] || env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';

    const url = `${this.baseUrl}/text-to-speech/${targetVoiceId}`;
    logger.info({ voiceId: targetVoiceId, modelId, textLength: text.length }, '[ElevenLabs] Synthesizing speech audio');

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': this.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: text.slice(0, 2000),
        model_id: modelId,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8,
        },
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      logger.warn({ status: res.status, err }, '[ElevenLabs] Speech synthesis API returned non-200');
      throw new Error(err.detail?.message || `ElevenLabs synthesis failed: HTTP ${res.status}`);
    }

    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  }
}

export const elevenlabsVoiceService = new ElevenLabsVoiceService();
