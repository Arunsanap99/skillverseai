import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Play, Pause, RotateCw, Square, Loader2, Sparkles } from 'lucide-react';
import { useFlashcardAiVoice } from '../../hooks/useFlashcardAiVoice';

const VOICE_PREFS_KEY = 'skillverse_flashcard_voice_prefs_v2';

const loadPrefs = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(VOICE_PREFS_KEY) || '{}');
    return {
      lang: ['en', 'hi', 'mr'].includes(raw?.lang) ? raw.lang : 'en',
      rate: [0.75, 1, 1.25, 1.5].includes(Number(raw?.rate)) ? Number(raw.rate) : 1,
      // Auto-read Question & Answer ON by default for immediate clear AI voice playback
      autoReadQ: typeof raw?.autoReadQ === 'boolean' ? raw.autoReadQ : true,
      autoReadA: typeof raw?.autoReadA === 'boolean' ? raw.autoReadA : true,
    };
  } catch {
    return { lang: 'en', rate: 1, autoReadQ: true, autoReadA: true };
  }
};

/**
 * Real AI Neural Voice toolbar (Gemini Live Kore / Aoede + instant LRU cache + prefetch)
 * with clean browser SpeechSynthesis fallback only when the AI TTS backend is unreachable.
 * Automatically reads each question as it appears and each answer on flip.
 */
export const FlashcardVoiceToolbar = ({
  cardId,
  deckId,
  deckLanguage = '',
  questionText = '',
  answerText = '',
  flipped = false,
  active = true,
  toggleTick = 0,
}) => {
  const tts = useFlashcardAiVoice();
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [autoReadQ, setAutoReadQ] = useState(true);
  const [autoReadA, setAutoReadA] = useState(true);
  const prevToggleRef = useRef(toggleTick);
  const prevDeckLangRef = useRef('');

  // Auto-sync voice language strictly to the active deck's selected language
  useEffect(() => {
    const rawLang = String(deckLanguage || '').trim();
    if (!rawLang || rawLang === prevDeckLangRef.current) return;
    prevDeckLangRef.current = rawLang;
    const mapped = /marathi/i.test(rawLang)
      ? 'mr'
      : /^(hindi|hinglish)$/i.test(rawLang)
        ? 'hi'
        : 'en';
    tts.setLang(mapped);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckLanguage, deckId]);

  // Hydrate persisted preferences once on mount
  useEffect(() => {
    const prefs = loadPrefs();
    // Respect active deck language when present; otherwise use saved preference
    if (!String(deckLanguage || '').trim()) {
      tts.setLang(prefs.lang);
    }
    tts.setRate(prefs.rate);
    setAutoReadQ(prefs.autoReadQ);
    setAutoReadA(prefs.autoReadA);
    setPrefsLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist voice preferences when updated
  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      localStorage.setItem(
        VOICE_PREFS_KEY,
        JSON.stringify({ lang: tts.lang, rate: tts.rate, autoReadQ, autoReadA })
      );
    } catch {
      // ignore quota errors
    }
  }, [prefsLoaded, tts.lang, tts.rate, autoReadQ, autoReadA]);

  // Stop previous audio on card/deck/flip/tab change; auto-read current face with real AI voice
  useEffect(() => {
    tts.stop();
    if (!active || !prefsLoaded) return;

    if (!flipped) {
      if (autoReadQ && questionText) {
        void tts.speak(questionText);
      }
      // Pre-warm answer audio in background so flipping plays immediately with zero lag
      if (autoReadA && answerText) {
        const timer = setTimeout(() => {
          void tts.prefetch(answerText);
        }, 250);
        return () => clearTimeout(timer);
      }
    } else if (autoReadA && answerText) {
      void tts.speak(answerText);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId, deckId, flipped, active, prefsLoaded, autoReadQ, autoReadA, tts.lang]);

  // Optional keyboard shortcut toggle (e.g. pressing "V" in StudyFlashcardsView)
  useEffect(() => {
    if (toggleTick === prevToggleRef.current) return;
    prevToggleRef.current = toggleTick;
    if (!active) return;
    const target = flipped ? answerText : questionText;
    if (tts.speaking) tts.togglePause();
    else if (target) void tts.speak(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toggleTick]);

  const activeText = flipped ? answerText : questionText;

  return (
    <div
      data-testid="flashcard-voice-toolbar"
      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#161E32] border border-slate-200/90 dark:border-[#29354D]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
            tts.provider === 'ai'
              ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
              : 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300'
          }`}
          title={tts.provider === 'ai' ? 'Powered by Gemini Live AI neural voice' : 'Using device fallback voice'}
        >
          {tts.loading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : tts.provider === 'ai' ? (
            <Sparkles className="w-3 h-3" />
          ) : (
            <Volume2 className="w-3 h-3" />
          )}
          <span>{tts.loading ? 'Generating...' : tts.provider === 'ai' ? 'AI Voice' : 'Voice'}</span>
        </span>

        <select
          aria-label="Flashcard voice language"
          value={tts.lang}
          onChange={(e) => {
            tts.stop();
            tts.setLang(e.target.value);
          }}
          className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-[11px] font-medium text-slate-800 dark:text-white"
        >
          <option value="en">English</option>
          <option value="hi">Hindi</option>
          <option value="mr">Marathi</option>
        </select>
        <select
          aria-label="Flashcard voice speed"
          value={tts.rate}
          onChange={(e) => tts.setRate(Number(e.target.value))}
          className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-[11px] font-medium text-slate-800 dark:text-white"
        >
          <option value={0.75}>0.75x</option>
          <option value={1}>1x</option>
          <option value={1.25}>1.25x</option>
          <option value={1.5}>1.5x</option>
        </select>
        <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 ml-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoReadQ}
            onChange={(e) => setAutoReadQ(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Auto Q
        </label>
        <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoReadA}
            onChange={(e) => setAutoReadA(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Auto A
        </label>
        {tts.autoplayBlocked && (
          <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
            Click Play once to enable auto-voice
          </span>
        )}
      </div>

      <div className="flex items-center gap-1">
        {tts.loading ? (
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[11px] font-semibold opacity-80"
          >
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Loading...</span>
          </button>
        ) : !tts.speaking ? (
          <button
            type="button"
            onClick={() => void tts.speak(activeText)}
            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-200 text-[11px] font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors cursor-pointer"
            title={flipped ? 'Read answer aloud' : 'Read question aloud'}
          >
            <Play className="w-3 h-3" />
            <span>{flipped ? 'Read Answer' : 'Read Question'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={tts.togglePause}
            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-indigo-300 dark:border-indigo-500/40 bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            {tts.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{tts.paused ? 'Resume' : 'Pause'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={tts.replay}
          aria-label="Replay audio"
          title="Replay"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <RotateCw className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={tts.stop}
          aria-label="Stop audio"
          title="Stop"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <Square className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
