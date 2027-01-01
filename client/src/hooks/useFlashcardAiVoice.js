import { useState, useEffect, useCallback, useRef } from 'react';
import { studyStudioApi } from '../services/studyAssistantService';

const MAX_CACHE_ENTRIES = 40;
const audioBlobCache = new Map(); // cacheKey -> blobUrl (shared across switches)

const VOICE_CONFIG = {
  en: { language: 'English', voiceId: 'gemini:Kore', bcp47: 'en-IN', fallbackPrefixes: ['en-in', 'en-us', 'en-gb', 'en'] },
  hi: { language: 'Hindi', voiceId: 'gemini:Aoede', bcp47: 'hi-IN', fallbackPrefixes: ['hi-in', 'hi'] },
  mr: { language: 'Marathi', voiceId: 'gemini:Aoede', bcp47: 'mr-IN', fallbackPrefixes: ['mr-in', 'mr', 'hi-in'] },
};

/**
 * Clean flashcard text so AI / browser TTS speaks naturally without reading
 * cloze tokens, markdown symbols, raw code fences, or URLs.
 */
export function cleanTextForSpeech(raw = '') {
  return String(raw || '')
    .replace(/\{\{c\d+::([^}]+)\}\}/gi, '$1')
    .replace(/```[\s\S]*?```/g, ' code block. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$?([^$]+)\$\$?/g, '$1')
    .replace(/[*_~#>|]+/g, ' ')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 1200);
}

const getCachedBlobUrl = (key) => {
  if (!audioBlobCache.has(key)) return '';
  const url = audioBlobCache.get(key);
  // Refresh LRU recency
  audioBlobCache.delete(key);
  audioBlobCache.set(key, url);
  return url;
};

const setCachedBlobUrl = (key, url) => {
  if (audioBlobCache.has(key)) {
    const old = audioBlobCache.get(key);
    if (old && old !== url) {
      try { URL.revokeObjectURL(old); } catch {}
    }
    audioBlobCache.delete(key);
  }
  while (audioBlobCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioBlobCache.keys().next().value;
    const oldestUrl = audioBlobCache.get(oldestKey);
    if (oldestUrl) {
      try { URL.revokeObjectURL(oldestUrl); } catch {}
    }
    audioBlobCache.delete(oldestKey);
  }
  audioBlobCache.set(key, url);
};

const pickBestBrowserVoice = (langCode) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const cfg = VOICE_CONFIG[langCode] || VOICE_CONFIG.en;
  for (const prefix of cfg.fallbackPrefixes) {
    const exact = voices.find((v) => v.lang?.toLowerCase() === prefix);
    if (exact) return exact;
    const partial = voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
    if (partial) return partial;
  }
  return voices[0] || null;
};

const buildCacheKey = (text, langCode) => {
  const cfg = VOICE_CONFIG[langCode] || VOICE_CONFIG.en;
  return `${cfg.voiceId}|${cfg.language}|${text}`;
};

/**
 * Resolve effective speech language: respects explicit HI/MR choice, and auto-detects
 * Devanagari cards so Hindi/Marathi flashcards never get read by an English voice.
 */
const resolveLangCode = (selectedLang, cleanText) => {
  if (selectedLang === 'hi' || selectedLang === 'mr') return selectedLang;
  if (/[\u0900-\u097F]/.test(cleanText)) {
    if (/(आहे|नाही|माझ्या|करायचे|काय|कसे|असते|होते)/.test(cleanText)) return 'mr';
    return 'hi';
  }
  return 'en';
};

/**
 * Clear AI neural voice hook for Flashcards powered by Gemini Live Native Audio TTS
 * (/api/v1/study/flashcards/tts), with LRU audio caching, background prefetch for
 * instant flip playback, AbortController cancellation, playback speed control, and
 * clean browser SpeechSynthesis fallback only when AI TTS is unreachable.
 */
export function useFlashcardAiVoice() {
  const [lang, setLang] = useState('en');
  const [rate, setRate] = useState(1);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [provider, setProvider] = useState('ai'); // 'ai' | 'browser'
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const audioRef = useRef(null);
  const abortRef = useRef(null);
  const prefetchAbortRef = useRef(null);
  const reqIdRef = useRef(0);
  const lastTextRef = useRef('');
  const rateRef = useRef(1);
  const modeRef = useRef('none'); // 'ai' | 'browser' | 'none'

  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) {
      try { audioRef.current.playbackRate = rate; } catch {}
    }
  }, [rate]);

  const stop = useCallback(() => {
    reqIdRef.current += 1;
    if (abortRef.current) {
      try { abortRef.current.abort(); } catch {}
      abortRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {}
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    modeRef.current = 'none';
    setLoading(false);
    setSpeaking(false);
    setPaused(false);
  }, []);

  useEffect(() => {
    return () => {
      if (prefetchAbortRef.current) {
        try { prefetchAbortRef.current.abort(); } catch {}
      }
      stop();
    };
  }, [stop]);

  const speakBrowserFallback = useCallback((clean, effectiveLang, activeReqId) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (reqIdRef.current === activeReqId) {
        setLoading(false);
        setSpeaking(false);
      }
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(clean);
      const voice = pickBestBrowserVoice(effectiveLang);
      const cfg = VOICE_CONFIG[effectiveLang] || VOICE_CONFIG.en;
      if (voice) {
        utt.voice = voice;
        utt.lang = voice.lang;
      } else {
        utt.lang = cfg.bcp47;
      }
      utt.rate = rateRef.current;
      utt.onstart = () => {
        if (reqIdRef.current !== activeReqId) return;
        modeRef.current = 'browser';
        setProvider('browser');
        setLoading(false);
        setSpeaking(true);
        setPaused(false);
      };
      utt.onend = () => {
        if (reqIdRef.current !== activeReqId) return;
        modeRef.current = 'none';
        setSpeaking(false);
        setPaused(false);
      };
      utt.onerror = () => {
        if (reqIdRef.current !== activeReqId) return;
        modeRef.current = 'none';
        setLoading(false);
        setSpeaking(false);
        setPaused(false);
      };
      window.speechSynthesis.speak(utt);
      return true;
    } catch {
      if (reqIdRef.current === activeReqId) {
        setLoading(false);
        setSpeaking(false);
      }
      return false;
    }
  }, []);

  const prefetch = useCallback(async (rawText) => {
    const clean = cleanTextForSpeech(rawText);
    if (!clean) return;
    const effectiveLang = resolveLangCode(lang, clean);
    const cacheKey = buildCacheKey(clean, effectiveLang);
    if (getCachedBlobUrl(cacheKey)) return;

    if (prefetchAbortRef.current) {
      try { prefetchAbortRef.current.abort(); } catch {}
    }
    const ctrl = new AbortController();
    prefetchAbortRef.current = ctrl;
    const cfg = VOICE_CONFIG[effectiveLang] || VOICE_CONFIG.en;
    try {
      const { blobUrl } = await studyStudioApi.synthesizeFlashcardTts({
        text: clean,
        language: cfg.language,
        voiceId: cfg.voiceId,
        signal: ctrl.signal,
      });
      setCachedBlobUrl(cacheKey, blobUrl);
    } catch {
      // silent prefetch failure
    } finally {
      if (prefetchAbortRef.current === ctrl) prefetchAbortRef.current = null;
    }
  }, [lang]);

  const speak = useCallback(async (rawText) => {
    const clean = cleanTextForSpeech(rawText);
    if (!clean) return false;
    lastTextRef.current = rawText;

    stop();
    const myReqId = reqIdRef.current;
    const effectiveLang = resolveLangCode(lang, clean);
    const cfg = VOICE_CONFIG[effectiveLang] || VOICE_CONFIG.en;
    const cacheKey = buildCacheKey(clean, effectiveLang);
    setAutoplayBlocked(false);

    let blobUrl = getCachedBlobUrl(cacheKey);
    if (!blobUrl) {
      setLoading(true);
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await studyStudioApi.synthesizeFlashcardTts({
          text: clean,
          language: cfg.language,
          voiceId: cfg.voiceId,
          signal: ctrl.signal,
        });
        if (reqIdRef.current !== myReqId) {
          // Still cache result for instant replay later
          setCachedBlobUrl(cacheKey, res.blobUrl);
          return false;
        }
        blobUrl = res.blobUrl;
        setCachedBlobUrl(cacheKey, blobUrl);
      } catch (err) {
        if (err?.code === 'ERR_CANCELED' || err?.isCanceled || reqIdRef.current !== myReqId) {
          return false;
        }
        // Real AI TTS unavailable right now — fall back cleanly to best browser voice
        return speakBrowserFallback(clean, effectiveLang, myReqId);
      } finally {
        if (abortRef.current === ctrl) abortRef.current = null;
      }
    }

    if (reqIdRef.current !== myReqId || !blobUrl) return false;

    const audio = new Audio(blobUrl);
    audio.playbackRate = rateRef.current;
    audioRef.current = audio;
    modeRef.current = 'ai';

    audio.onended = () => {
      if (reqIdRef.current !== myReqId) return;
      modeRef.current = 'none';
      audioRef.current = null;
      setSpeaking(false);
      setPaused(false);
    };
    audio.onerror = () => {
      if (reqIdRef.current !== myReqId) return;
      audioRef.current = null;
      speakBrowserFallback(clean, effectiveLang, myReqId);
    };

    try {
      await audio.play();
      if (reqIdRef.current !== myReqId) {
        audio.pause();
        return false;
      }
      setProvider('ai');
      setLoading(false);
      setSpeaking(true);
      setPaused(false);
      return true;
    } catch (playErr) {
      setLoading(false);
      if (playErr?.name === 'NotAllowedError') {
        // Browser autoplay policy blocked sound before first click
        setAutoplayBlocked(true);
        setSpeaking(false);
        return false;
      }
      return speakBrowserFallback(clean, effectiveLang, myReqId);
    }
  }, [lang, stop, speakBrowserFallback]);

  const togglePause = useCallback(() => {
    if (modeRef.current === 'ai' && audioRef.current) {
      if (paused) {
        audioRef.current.play().catch(() => {});
        setPaused(false);
      } else {
        audioRef.current.pause();
        setPaused(true);
      }
      return;
    }
    if (modeRef.current === 'browser' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (paused) {
        window.speechSynthesis.resume();
        setPaused(false);
      } else {
        window.speechSynthesis.pause();
        setPaused(true);
      }
    }
  }, [paused]);

  const replay = useCallback(() => {
    if (lastTextRef.current) speak(lastTextRef.current);
  }, [speak]);

  return {
    supported: true,
    loading,
    speaking,
    paused,
    provider,
    autoplayBlocked,
    lang,
    setLang,
    rate,
    setRate,
    speak,
    prefetch,
    stop,
    togglePause,
    replay,
  };
}
