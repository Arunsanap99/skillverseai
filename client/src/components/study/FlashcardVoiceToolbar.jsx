import React, { useEffect, useState } from 'react';
import { Volume2, Play, Pause, RotateCw, Square } from 'lucide-react';
import { useSpeechReader } from '../../hooks/useSpeechReader';

const VOICE_PREFS_KEY = 'skillverse_flashcard_voice_prefs_v1';

const loadPrefs = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(VOICE_PREFS_KEY) || '{}');
    return {
      lang: ['en', 'hi', 'mr'].includes(raw?.lang) ? raw.lang : 'en',
      rate: [0.75, 1, 1.25, 1.5].includes(Number(raw?.rate)) ? Number(raw.rate) : 1,
      autoReadQ: Boolean(raw?.autoReadQ),
      autoReadA: Boolean(raw?.autoReadA),
    };
  } catch {
    return { lang: 'en', rate: 1, autoReadQ: false, autoReadA: false };
  }
};

/**
 * Reusable multilingual (EN / HI / MR) voice toolbar powered by useSpeechReader.js.
 * Persists user voice preferences locally and automatically stops playback on card/deck/tab change.
 */
export const FlashcardVoiceToolbar = ({
  cardId,
  deckId,
  questionText = '',
  answerText = '',
  flipped = false,
  active = true,
}) => {
  const tts = useSpeechReader();
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [autoReadQ, setAutoReadQ] = useState(false);
  const [autoReadA, setAutoReadA] = useState(false);

  // Hydrate persisted preferences once on mount
  useEffect(() => {
    const prefs = loadPrefs();
    tts.setLang(prefs.lang);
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

  // Stop speech when leaving Flashcards tab or changing deck/card; optionally auto-read
  useEffect(() => {
    tts.stop();
    if (!active || !prefsLoaded) return;
    if (!flipped && autoReadQ && questionText) {
      tts.speak(questionText);
    } else if (flipped && autoReadA && answerText) {
      tts.speak(answerText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId, deckId, flipped, active, prefsLoaded]);

  if (!tts.supported) return null;

  const activeText = flipped ? answerText : questionText;

  return (
    <div
      data-testid="flashcard-voice-toolbar"
      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#161E32] border border-slate-200/90 dark:border-[#29354D]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Volume2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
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
      </div>

      <div className="flex items-center gap-1">
        {!tts.speaking ? (
          <button
            type="button"
            onClick={() => tts.speak(activeText)}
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
