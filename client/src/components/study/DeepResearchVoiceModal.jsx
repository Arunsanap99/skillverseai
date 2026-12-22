import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, MicOff, PhoneOff } from 'lucide-react';
import { drawSkillioOrbFrame } from '../ai-assistant/SkillioVoiceMode';

const LANGS = [
  { id: 'en-IN', label: 'EN' },
  { id: 'hi-IN', label: 'HI' },
  { id: 'mr-IN', label: 'MR' },
];

function stripForSpeech(md = '') {
  const clean = String(md || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[\d{1,3}\]/g, '')
    .replace(/[#*_`>~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= 360) return clean;
  const sliced = clean.slice(0, 360);
  const lastStop = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf('? '), sliced.lastIndexOf('! '), sliced.lastIndexOf('। '));
  return lastStop > 90 ? sliced.slice(0, lastStop + 1) : sliced;
}

function pickBestVoice(voices = [], lang = 'en-IN') {
  const prefix = lang.slice(0, 2).toLowerCase();
  const matching = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith(prefix));
  const pool = matching.length ? matching : voices;
  const rank = (v) => {
    const n = `${v.name || ''} ${v.voiceURI || ''}`.toLowerCase();
    let s = 0;
    if (/natural|neural|online/.test(n)) s += 50;
    if (/google/.test(n)) s += 30;
    if (/neerja|prabhat|swara|madhur|aarohi|manohar|aria|sonia|ava|andrew|jenny/.test(n)) s += 25;
    if (String(v.lang || '').toLowerCase() === lang.toLowerCase()) s += 15;
    if (/microsoft/.test(n)) s += 8;
    return s;
  };
  return [...pool].sort((a, b) => rank(b) - rank(a))[0] || null;
}

/**
 * Fast, real-time, interruptible Voice Conversation bar inside the chat composer.
 * Centers the Skillio animated orb (ChatGPT-style) and sends spoken turns immediately
 * without blocking on the previous reply.
 */
export const DeepResearchVoiceModal = ({
  open,
  onClose,
  onAskVoice,
  language = 'auto',
}) => {
  const initialLang = language === 'hindi' ? 'hi-IN' : language === 'marathi' ? 'mr-IN' : 'en-IN';
  const [voiceLang, setVoiceLang] = useState(initialLang);
  const [status, setStatus] = useState('listening'); // 'listening' | 'thinking' | 'speaking' | 'error'
  const [muted, setMuted] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const [voices, setVoices] = useState([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');

  const canvasRef = useRef(null);
  const recRef = useRef(null);
  const rafRef = useRef(null);
  const activeRef = useRef(false);
  const mutedRef = useRef(false);
  const statusRef = useRef('listening');
  const turnIdRef = useRef(0);
  const onAskVoiceRef = useRef(onAskVoice);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const levelRef = useRef(0);
  const silenceTimerRef = useRef(null);
  const voiceUriRef = useRef('');
  const voicesRef = useRef([]);

  onAskVoiceRef.current = onAskVoice;
  mutedRef.current = muted;
  statusRef.current = status;
  voiceUriRef.current = selectedVoiceUri;
  voicesRef.current = voices;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length) {
        setVoices(list);
        if (!voiceUriRef.current) {
          const best = pickBestVoice(list, voiceLang);
          if (best) setSelectedVoiceUri(best.voiceURI);
        }
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
  }, [voiceLang]);

  const stopSpeech = useCallback(() => {
    try { window.speechSynthesis?.cancel?.(); } catch { }
  }, []);

  const stopMicMeter = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch { }
      audioCtxRef.current = null;
    }
    levelRef.current = 0;
    setMicLevel(0);
  }, []);

  const stopRecognition = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recRef.current) {
      try {
        recRef.current.onend = null;
        recRef.current.onerror = null;
        recRef.current.onresult = null;
        recRef.current.stop();
      } catch { }
      recRef.current = null;
    }
  }, []);

  const startRecognitionRef = useRef(null);

  // Non-blocking send: cancels any older speech and fires the new message immediately
  const sendTurnNow = useCallback(async (spokenText) => {
    const cleanSpoken = String(spokenText || '').trim();
    if (!cleanSpoken || !activeRef.current) return;

    const myTurn = ++turnIdRef.current;
    stopSpeech();
    stopRecognition();
    setStatus('thinking');
    setTranscript(cleanSpoken);
    setErrorMsg('');

    try {
      const answer = await onAskVoiceRef.current?.(cleanSpoken);
      // Ignore stale reply if user already spoke a newer message
      if (!activeRef.current || myTurn !== turnIdRef.current) return;
      const clean = stripForSpeech(answer || '');
      if (clean && typeof window !== 'undefined' && window.speechSynthesis && !mutedRef.current) {
        stopSpeech();
        stopRecognition(); // Pause mic while AI speaks to prevent echo/self-transcription
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = voiceLang;
        utter.rate = 1.02;
        utter.pitch = 1.02;
        const chosen = voicesRef.current.find((v) => v.voiceURI === voiceUriRef.current) || pickBestVoice(voicesRef.current, voiceLang);
        if (chosen) {
          utter.voice = chosen;
          utter.lang = chosen.lang || voiceLang;
        }
        setStatus('speaking');
        const resume = () => {
          if (myTurn === turnIdRef.current && activeRef.current && !mutedRef.current) {
            setTranscript('');
            setStatus('listening');
            setTimeout(() => startRecognitionRef.current?.(), 250);
          }
        };
        utter.onend = resume;
        utter.onerror = resume;
        window.speechSynthesis.speak(utter);
      } else if (myTurn === turnIdRef.current && activeRef.current && !mutedRef.current) {
        setStatus('listening');
        setTimeout(() => startRecognitionRef.current?.(), 200);
      }
    } catch (err) {
      if (myTurn === turnIdRef.current) {
        setErrorMsg(err?.message || 'Voice turn failed.');
        if (activeRef.current && !mutedRef.current) {
          setStatus('listening');
          setTimeout(() => startRecognitionRef.current?.(), 300);
        }
      }
    }
  }, [voiceLang, stopSpeech, stopRecognition]);

  const startRecognition = useCallback(() => {
    if (!activeRef.current || mutedRef.current) return;
    const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
    if (!SR) {
      setStatus('error');
      setErrorMsg('Use Chrome/Edge for voice.');
      return;
    }
    stopRecognition();

    const rec = new SR();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.continuous = true;

    let sentOffset = 0;

    rec.onresult = (event) => {
      // Interrupt AI speech the instant the user starts talking again
      if (statusRef.current === 'speaking') stopSpeech();

      let pendingFinal = '';
      let interim = '';
      for (let i = sentOffset; i < event.results.length; i += 1) {
        const chunk = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) pendingFinal += `${chunk} `;
        else interim += chunk;
      }
      const liveText = `${pendingFinal}${interim}`.trim();
      if (!liveText) return;
      setTranscript(liveText);
      setErrorMsg('');

      // Fast 750ms pause-to-send without waiting for any previous reply!
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        if (!activeRef.current || mutedRef.current) return;
        const toSend = `${pendingFinal}${interim}`.trim();
        if (toSend) {
          sentOffset = event.results.length;
          sendTurnNow(toSend);
        }
      }, 750);
    };

    rec.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatus('error');
        setErrorMsg('Allow mic access.');
        return;
      }
      setErrorMsg(`Mic: ${event.error}`);
    };

    rec.onend = () => {
      recRef.current = null;
      if (activeRef.current && !mutedRef.current) {
        setTimeout(() => startRecognitionRef.current?.(), 180);
      }
    };

    recRef.current = rec;
    try {
      rec.start();
      if (statusRef.current !== 'speaking') setStatus('listening');
    } catch { }
  }, [voiceLang, stopRecognition, stopSpeech, sendTurnNow]);

  startRecognitionRef.current = startRecognition;

  useEffect(() => {
    if (!open) {
      activeRef.current = false;
      turnIdRef.current += 1;
      stopRecognition();
      stopSpeech();
      stopMicMeter();
      return;
    }
    activeRef.current = true;
    setErrorMsg('');
    setTranscript('');
    setMuted(false);

    const init = async () => {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!activeRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          micStreamRef.current = stream;
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            audioCtxRef.current = ctx;
            const src = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            src.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);
            const sample = () => {
              if (!activeRef.current || !audioCtxRef.current) return;
              analyser.getByteFrequencyData(data);
              const avg = data.reduce((a, b) => a + b, 0) / data.length / 255;
              levelRef.current = Math.min(1, avg * 2.6);
              setMicLevel(levelRef.current);
              setTimeout(() => requestAnimationFrame(sample), 60);
            };
            requestAnimationFrame(sample);
          }
        }
      } catch {
        setStatus('error');
        setErrorMsg('Mic permission denied.');
        return;
      }
      // Natural greeting FIRST, then start listening only after greeting finishes (zero self-transcription!)
      const greetings = {
        'hi-IN': 'नमस्ते! बताइए, क्या बात करें?',
        'mr-IN': 'नमस्कार! सांगा, काय बोलायचे आहे?',
        'en-IN': 'Hey! Go ahead, I am listening.',
      };
      if (typeof window !== 'undefined' && window.speechSynthesis && !mutedRef.current) {
        stopSpeech();
        setStatus('speaking');
        const u = new SpeechSynthesisUtterance(greetings[voiceLang] || greetings['en-IN']);
        u.lang = voiceLang;
        u.rate = 1.02;
        const chosen = voicesRef.current.find((v) => v.voiceURI === voiceUriRef.current) || pickBestVoice(voicesRef.current, voiceLang);
        if (chosen) {
          u.voice = chosen;
          u.lang = chosen.lang || voiceLang;
        }
        const afterGreet = () => {
          if (activeRef.current && !mutedRef.current) {
            setStatus('listening');
            setTimeout(() => startRecognitionRef.current?.(), 220);
          }
        };
        u.onend = afterGreet;
        u.onerror = afterGreet;
        window.speechSynthesis.speak(u);
      } else {
        startRecognitionRef.current?.();
      }
    };
    init();

    return () => {
      activeRef.current = false;
      turnIdRef.current += 1;
      stopRecognition();
      stopSpeech();
      stopMicMeter();
    };
  }, [open, voiceLang, stopRecognition, stopSpeech, stopMicMeter]);

  // Centered 38px animated orb reusing Skillo's drawSkillioOrbFrame
  useEffect(() => {
    if (!open || !canvasRef.current) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const cssSize = 38;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = cssSize * dpr;
    canvas.height = cssSize * dpr;
    let phase = 0;

    const tick = () => {
      const isDark = document.documentElement.classList.contains('dark');
      const cur = statusRef.current;
      const speaking = cur === 'speaking';
      const thinking = cur === 'thinking';
      const liveLvl = mutedRef.current ? 0 : levelRef.current;
      phase += speaking ? 0.09 : thinking ? 0.045 : 0.02;
      const wave = speaking
        ? 0.6 + Math.sin(phase * 2.1) * 0.28
        : thinking
          ? 0.26 + Math.sin(phase) * 0.12
          : liveLvl * 0.9;

      drawSkillioOrbFrame(ctx, {
        cssSize,
        dpr,
        restR: 13,
        curState: cur,
        muted: mutedRef.current,
        isDark,
        speakEnv: wave,
        smoothedLevel: speaking ? 0.55 : thinking ? 0.25 : liveLvl,
        smoothedBands: [wave * 0.85, wave, wave * 0.7, wave * 0.5],
        energyPhase: phase,
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [open]);

  if (!open) return null;

  const statusLabel = muted
    ? 'Muted'
    : status === 'listening'
      ? 'Listening'
      : status === 'thinking'
        ? 'Replying…'
        : status === 'speaking'
          ? 'Speaking'
          : 'Unavailable';

  const barH = (idx) => {
    if (muted || status === 'error') return 3;
    if (status === 'speaking' || status === 'thinking') return [6, 12, 16, 12, 6][idx];
    return Math.round(Math.min(16, [4, 6, 8, 6, 4][idx] + micLevel * 11));
  };

  return (
    <div className="-mx-2.5 sm:-mx-3 -mt-2.5 sm:-mt-3 mb-2 px-3 py-2 rounded-t-2xl border-b border-app-border/70 bg-slate-50/90 dark:bg-white/[0.03] grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs">
      {/* Left: Language + Voice + Status */}
      <div className="flex items-center gap-1.5 min-w-0">
        <select
          aria-label="Voice language"
          value={voiceLang}
          onChange={(e) => {
            const next = e.target.value;
            setVoiceLang(next);
            const best = pickBestVoice(voicesRef.current, next);
            if (best) setSelectedVoiceUri(best.voiceURI);
          }}
          className="h-6 px-1.5 rounded-md border border-app-border bg-white dark:bg-[#151B33] text-[10px] font-medium text-app-text cursor-pointer shrink-0"
        >
          {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
        {voices.length > 0 && (
          <select
            aria-label="Select voice"
            value={selectedVoiceUri}
            onChange={(e) => setSelectedVoiceUri(e.target.value)}
            className="hidden md:block h-6 px-1.5 rounded-md border border-app-border bg-white dark:bg-[#151B33] text-[10px] text-app-text max-w-[105px] truncate cursor-pointer shrink-0"
          >
            {voices
              .filter((v) => String(v.lang || '').toLowerCase().startsWith(voiceLang.slice(0, 2).toLowerCase()))
              .slice(0, 12)
              .map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name.replace(/Microsoft |Google |Online \(Natural\) - /gi, '').trim()}
                </option>
              ))}
          </select>
        )}
        <span className="hidden sm:inline text-[11px] font-medium text-app-muted truncate">
          {errorMsg || transcript || statusLabel}
        </span>
      </div>

      {/* Center: ChatGPT-style Orb + Flanking Waveforms */}
      <div className="flex items-center justify-center gap-2 shrink-0">
        <div className="flex items-center gap-[2px] h-4" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`w-[2px] rounded-full transition-all duration-75 ${muted ? 'bg-slate-400/40' : status === 'speaking' ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'}`}
              style={{ height: `${barH(i)}px` }}
            />
          ))}
        </div>
        <canvas ref={canvasRef} style={{ width: 38, height: 38 }} className="block shrink-0" />
        <div className="flex items-center gap-[2px] h-4" aria-hidden="true">
          {[2, 3, 4].map((i) => (
            <span
              key={i}
              className={`w-[2px] rounded-full transition-all duration-75 ${muted ? 'bg-slate-400/40' : status === 'speaking' ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'}`}
              style={{ height: `${barH(i)}px` }}
            />
          ))}
        </div>
      </div>

      {/* Right: Mute + End Call */}
      <div className="flex items-center justify-end gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMuted((m) => {
              const next = !m;
              if (next) {
                stopRecognition();
                stopSpeech();
              } else {
                startRecognition();
              }
              return next;
            });
          }}
          title={muted ? 'Unmute' : 'Mute'}
          className={`w-7 h-7 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${muted
            ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
            : 'border-app-border bg-white dark:bg-transparent text-app-muted hover:text-app-text hover:bg-app-hover'
            }`}
        >
          {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          title="End voice"
          aria-label="End voice"
          className="w-7 h-7 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <PhoneOff className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
