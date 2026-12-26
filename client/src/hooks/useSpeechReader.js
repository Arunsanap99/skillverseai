import { useState, useEffect, useCallback, useRef } from 'react';

const LANG_PREFIX = {
  en: ['en-IN', 'en-US', 'en-GB', 'en'],
  hi: ['hi-IN', 'hi'],
  mr: ['mr-IN', 'mr', 'hi-IN'],
};

const pickBestVoice = (voices, langCode) => {
  const candidates = LANG_PREFIX[langCode] || LANG_PREFIX.en;
  for (const prefix of candidates) {
    const exact = voices.find((v) => v.lang?.toLowerCase() === prefix.toLowerCase());
    if (exact) return exact;
    const partial = voices.find((v) => v.lang?.toLowerCase().startsWith(prefix.toLowerCase()));
    if (partial) return partial;
  }
  return voices[0] || null;
};

/**
 * Lightweight, free browser SpeechSynthesis hook supporting EN, HI, MR voices,
 * Play/Pause/Resume/Replay/Stop, speed control, and automatic cleanup on unmount.
 */
export function useSpeechReader() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [lang, setLang] = useState('en');
  const [rate, setRate] = useState(1);
  const lastTextRef = useRef('');

  useEffect(() => {
    if (!supported) return undefined;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices() || []);
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cleanup errors
      }
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setSpeaking(false);
    setPaused(false);
  }, [supported]);

  const speak = useCallback(
    (text) => {
      if (!supported) return false;
      const clean = String(text || '').trim();
      if (!clean) return false;
      lastTextRef.current = clean;
      stop();

      const utter = new SpeechSynthesisUtterance(clean);
      const voice = pickBestVoice(voices, lang);
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      } else {
        utter.lang = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';
      }
      utter.rate = rate;
      utter.onstart = () => {
        setSpeaking(true);
        setPaused(false);
      };
      utter.onend = () => {
        setSpeaking(false);
        setPaused(false);
      };
      utter.onerror = () => {
        setSpeaking(false);
        setPaused(false);
      };
      window.speechSynthesis.speak(utter);
      return true;
    },
    [supported, voices, lang, rate, stop]
  );

  const togglePause = useCallback(() => {
    if (!supported || !speaking) return;
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  }, [supported, speaking, paused]);

  const replay = useCallback(() => {
    if (lastTextRef.current) speak(lastTextRef.current);
  }, [speak]);

  return {
    supported,
    speaking,
    paused,
    lang,
    setLang,
    rate,
    setRate,
    speak,
    stop,
    togglePause,
    replay,
  };
}
