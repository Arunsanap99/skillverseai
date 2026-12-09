import { useState, useRef, useCallback, useEffect } from 'react';
import { communicationCoachApi } from '../../services/communicationCoachService';

const EMOTION_PROSODY = {
  happy: { pitch: 1.1, rateMul: 1.04 },
  excited: { pitch: 1.15, rateMul: 1.08 },
  sad: { pitch: 0.92, rateMul: 0.9 },
  tired: { pitch: 0.9, rateMul: 0.88 },
  confused: { pitch: 1.02, rateMul: 0.93 },
  warm: { pitch: 1.04, rateMul: 0.98 },
  encouraging: { pitch: 1.08, rateMul: 1.02 },
  curious: { pitch: 1.08, rateMul: 1.0 },
  empathetic: { pitch: 0.95, rateMul: 0.92 },
  celebratory: { pitch: 1.14, rateMul: 1.06 },
  calm: { pitch: 0.96, rateMul: 0.94 },
};

function pickPreferredVoice(preferIndianEnglish = true, voiceGender = 'female') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length === 0) return null;

  if (preferIndianEnglish) {
    const enInVoices = voices.filter(
      (v) =>
        v.lang?.toLowerCase() === 'en-in' ||
        v.lang?.toLowerCase() === 'en_in' ||
        v.lang?.toLowerCase().startsWith('en-in') ||
        (/india/i.test(v.name) && v.lang?.toLowerCase().startsWith('en'))
    );

    if (enInVoices.length > 0) {
      // Score voices so high-quality Neural/Natural/Online Indian voices always beat robotic SAPI5 voices
      const scoreVoice = (v) => {
        const name = v.name.toLowerCase();
        let s = 0;
        if (name.includes('natural') || name.includes('neural')) s += 50;
        if (name.includes('online')) s += 30;
        if (name.includes('google')) s += 25;
        if (voiceGender === 'male' && (name.includes('prabhat') || name.includes('rishi') || name.includes('male'))) s += 20;
        if (voiceGender !== 'male' && (name.includes('neerja') || name.includes('veena') || name.includes('female'))) s += 20;
        if (name.includes('ravi') || name.includes('heera')) s -= 10; // legacy robotic desktop SAPI5
        return s;
      };
      const sorted = [...enInVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a));
      return sorted[0];
    }
  }

  return (
    voices.find((v) => /natural|neural/i.test(v.name) && v.lang?.toLowerCase().startsWith('en')) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('en-gb')) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('en-us')) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('en')) ||
    voices[0]
  );
}

export function useCoachVoice(voiceSettings = {}) {
  const [speakingId, setSpeakingId] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioRef = useRef(null);
  const cancelledRef = useRef(false);
  const serverTtsAvailableRef = useRef(true);

  const playbackRate = Number(voiceSettings.playbackRate || 1.0);
  const preferIndianEnglish = voiceSettings.preferIndianEnglish !== false;
  const voicePersona = voiceSettings.voicePersona || 'neerja';
  const voiceGender = voicePersona === 'kabir' || voicePersona === 'prabhat' ? 'male' : 'female';

  // Ensure browser voice list is hydrated on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    window.speechSynthesis.getVoices();
    const onVoicesChanged = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
    };
  }, []);

  const stop = useCallback(() => {
    cancelledRef.current = true;
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingId(null);
  }, []);

  useEffect(() => () => stop(), [stop]);

  const speakSingleUtterance = useCallback(
    async (text, emotion = 'warm') => {
      if (!text || cancelledRef.current) return;

      // Try server ElevenLabs expressive TTS first only when available
      if (serverTtsAvailableRef.current) {
        try {
          const res = await communicationCoachApi.synthesizeVoice({
            text,
            emotion,
            personaId: voicePersona,
          });
          if (!cancelledRef.current && res?.blob) {
            const url = URL.createObjectURL(res.blob);
            await new Promise((resolve) => {
              const audio = new Audio(url);
              audio.playbackRate = playbackRate;
              audioRef.current = audio;
              audio.onended = () => {
                URL.revokeObjectURL(url);
                resolve();
              };
              audio.onerror = () => {
                URL.revokeObjectURL(url);
                resolve();
              };
              audio.play().catch(resolve);
            });
            return;
          }
          // Server indicated browser TTS fallback; skip future redundant HTTP calls
          serverTtsAvailableRef.current = false;
        } catch {
          serverTtsAvailableRef.current = false;
        }
      }

      if (cancelledRef.current || typeof window === 'undefined' || !window.speechSynthesis) return;

      await new Promise((resolve) => {
        const utter = new SpeechSynthesisUtterance(text);
        const voice = pickPreferredVoice(preferIndianEnglish, voiceGender);
        if (voice) {
          utter.voice = voice;
          utter.lang = voice.lang || (preferIndianEnglish ? 'en-IN' : 'en-US');
        } else {
          utter.lang = preferIndianEnglish ? 'en-IN' : 'en-US';
        }
        const prosody = EMOTION_PROSODY[emotion] || EMOTION_PROSODY.warm;
        // Keep a confident, steady Indian English delivery
        utter.pitch = Math.max(0.92, Math.min(1.06, prosody.pitch * 0.98));
        utter.rate = Math.max(0.75, Math.min(1.45, playbackRate * prosody.rateMul));
        utter.onend = resolve;
        utter.onerror = resolve;
        window.speechSynthesis.speak(utter);
      });
    },
    [playbackRate, preferIndianEnglish, voicePersona, voiceGender]
  );

  /**
   * Speaks corrected sentence first (if present), then speaks AI reply afterward.
   */
  const speakSequence = useCallback(
    async ({ messageId, correctedText = null, replyText = '', emotion = 'warm' }) => {
      stop();
      cancelledRef.current = false;
      setSpeakingId(messageId);
      setIsSpeaking(true);

      try {
        if (correctedText && !cancelledRef.current) {
          await speakSingleUtterance(correctedText, 'calm');
        }
        if (replyText && !cancelledRef.current) {
          await speakSingleUtterance(replyText, emotion);
        }
      } finally {
        if (!cancelledRef.current) {
          setIsSpeaking(false);
          setSpeakingId(null);
        }
      }
    },
    [speakSingleUtterance, stop]
  );

  return {
    isSpeaking,
    speakingId,
    speakSequence,
    stop,
  };
}
