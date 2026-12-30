import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import {
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Check,
  X,
  Mic,
  Users,
  User,
  Briefcase,
  Sparkles,
  Maximize2,
  Minimize2,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import {
  INTERVIEWER_PERSONAS,
  getInterviewerPersona,
  buildStandardizedIntro,
} from '../../data/interviewerPersonas';
import { interviewService } from '../../services/interviewService';
import { AIAvatar } from './AIAvatar';
import { InterviewFlowHeader } from './InterviewFlowHeader';

/**
 * Compact 16:9 Portrait Card Media
 */
const CompactPortrait = ({ persona, isSelected }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = (persona?.name || 'AI')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#111A29]">
      {!imgFailed && persona.avatarUrl ? (
        <img
          src={persona.avatarUrl}
          alt={persona.name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-200 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#F8FAFC] dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC]">
          <div className="w-12 h-12 rounded-full bg-[#EAF0FF] dark:bg-[#202D4B] border border-[#5064F5]/30 dark:border-[#809AFF]/40 flex items-center justify-center text-base font-bold text-[#5064F5] dark:text-[#809AFF]">
            {initials}
          </div>
        </div>
      )}

      {isSelected && (
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.16 }}
          className="absolute top-2.5 right-2.5 inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#5064F5] text-white border border-white/25 shadow-sm"
          aria-hidden="true"
        >
          <Check className="w-4 h-4 stroke-[2.75]" />
        </motion.div>
      )}
    </div>
  );
};

/**
 * Premium 1080p MuseTalk + Assigned Voice Video Preview Modal
 */
const InterviewerPreviewModal = ({ persona, language = 'English', onClose }) => {
  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const transcriptRef = useRef(null);
  const userPausedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [transcriptExpanded, setTranscriptExpanded] = useState(false);
  const [isTranscriptOverflowing, setIsTranscriptOverflowing] = useState(true);
  const [videoError, setVideoError] = useState('');
  const [isFallbackSpeaking, setIsFallbackSpeaking] = useState(false);
  const [fallbackViseme, setFallbackViseme] = useState('REST');
  const [fallbackSpeechLevel, setFallbackSpeechLevel] = useState(0);

  // Drive approximate browser lip-sync + periodic blinking while fallback Web Speech plays
  useEffect(() => {
    if (!videoError) return undefined;
    const seq = ['AA', 'E', 'O', 'REST', 'FV', 'AA', 'L', 'M', 'O', 'E'];
    let idx = 0;
    let blinkTimer;
    const mouthTimer = isFallbackSpeaking
      ? setInterval(() => {
          idx = (idx + 1) % seq.length;
          setFallbackViseme(seq[idx]);
          setFallbackSpeechLevel(seq[idx] === 'REST' ? 0.08 : 0.45 + (idx % 3) * 0.16);
        }, 140)
      : null;
    if (!isFallbackSpeaking) {
      setFallbackViseme('REST');
      setFallbackSpeechLevel(0);
    }
    const scheduleBlink = () => {
      blinkTimer = setTimeout(() => {
        if (!isFallbackSpeaking) {
          setFallbackViseme('BLINK');
          setTimeout(() => setFallbackViseme('REST'), 140);
        }
        scheduleBlink();
      }, 3200);
    };
    scheduleBlink();
    return () => {
      if (mouthTimer) clearInterval(mouthTimer);
      if (blinkTimer) clearTimeout(blinkTimer);
    };
  }, [videoError, isFallbackSpeaking]);

  const introQuote = persona
    ? persona.introMessage || buildStandardizedIntro(persona.name, language)
    : '';

  const fallbackAudioRef = useRef(null);
  const stopFallbackSpeech = useCallback(() => {
    if (fallbackAudioRef.current) {
      try {
        fallbackAudioRef.current.pause();
        const prevSrc = fallbackAudioRef.current.src;
        fallbackAudioRef.current.src = '';
        if (prevSrc?.startsWith('blob:')) URL.revokeObjectURL(prevSrc);
      } catch (_) {}
      fallbackAudioRef.current = null;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch (_) {}
    setIsFallbackSpeaking(false);
    setIsPlaying(false);
  }, []);

  const startFallbackSpeech = useCallback(async () => {
    if (!persona || !introQuote) return;
    stopFallbackSpeech();

    // First try the exact same neural Gemini voice used in the live interview
    try {
      const audioUrl = await interviewService.getSpeechAudio(
        introQuote,
        persona.ttsVoice || persona.voice,
        persona.geminiVoice
      );
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.volume = isMuted ? 0 : volume;
        fallbackAudioRef.current = audio;
        audio.onplay = () => {
          setIsFallbackSpeaking(true);
          setIsPlaying(true);
        };
        audio.onended = () => {
          stopFallbackSpeech();
        };
        audio.onerror = () => {
          stopFallbackSpeech();
        };
        await audio.play();
        return;
      }
    } catch (_) {}

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setIsFallbackSpeaking(true);
      setIsPlaying(true);
      return;
    }
    try {
      const utter = new SpeechSynthesisUtterance(introQuote);
      const langCode = /hindi/i.test(language) ? 'hi-IN' : /marathi/i.test(language) ? 'mr-IN' : 'en-IN';
      utter.lang = langCode;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const isFemale = String(persona?.gender || '').toLowerCase() === 'female';
      const femaleHints = /(female|woman|neerja|swara|heera|kalpana|zira|aria|jenny|samantha|victoria|karen|veena|lekha|priya|aditi|raveena)/i;
      const maleHints = /(\bmale\b|\bman\b|prabhat|ravi|hemant|madhur|david|mark|daniel|alex|guy|ryan|rishabh|arjun)/i;
      const neuralHints = /(natural|neural|online|google)/i;
      const langPool = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith(langCode.slice(0, 2)));
      const pool = langPool.length ? langPool : voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('en'));
      const genderPool = (pool.length ? pool : voices).filter((v) => (isFemale ? femaleHints.test(v.name) : maleHints.test(v.name)));
      const matchedVoice = genderPool.find((v) => neuralHints.test(v.name)) || genderPool[0] || pool.find((v) => neuralHints.test(v.name)) || pool[0];
      if (matchedVoice) utter.voice = matchedVoice;
      utter.pitch = isFemale ? 1.04 : 0.94;
      utter.rate = 0.96;
      utter.volume = isMuted ? 0 : volume;
      utter.onstart = () => {
        setIsFallbackSpeaking(true);
        setIsPlaying(true);
      };
      utter.onend = () => {
        setIsFallbackSpeaking(false);
        setIsPlaying(false);
      };
      utter.onerror = () => {
        setIsFallbackSpeaking(false);
        setIsPlaying(false);
      };
      window.speechSynthesis.speak(utter);
    } catch (_) {
      setIsFallbackSpeaking(false);
      setIsPlaying(false);
    }
  }, [persona, introQuote, language, isMuted, volume, stopFallbackSpeech]);

  // Prevent background page scrolling while modal is open + focus management
  useEffect(() => {
    if (!persona) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [persona, onClose]);

  // Listen for browser fullscreen state transitions
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Load selected interviewer 1080p introduction video and clean up on close/switch
  useEffect(() => {
    const el = videoRef.current;
    if (!persona) {
      if (el) {
        try {
          el.pause();
          el.removeAttribute('src');
          el.load();
        } catch (_) {}
      }
      setIsPlaying(false);
      setIsBuffering(false);
      setCurrentTime(0);
      setDuration(0);
      setVideoError('');
      setTranscriptExpanded(false);
      return;
    }

    userPausedRef.current = false;
    setVideoError('');
    setCurrentTime(0);
    setDuration(0);
    setTranscriptExpanded(false);

    if (!el || !persona.previewVideoUrl) {
      setVideoError('Preview video is unavailable for this interviewer.');
      return;
    }

    setIsBuffering(true);
    el.pause();
    el.src = persona.previewVideoUrl;
    el.poster = persona.avatarUrl || '';
    el.volume = volume;
    el.muted = isMuted;
    el.currentTime = 0;
    el.load();
    el.play()
      .then(() => {
        setIsPlaying(true);
        setIsBuffering(false);
      })
      .catch(() => {
        setIsPlaying(false);
        setIsBuffering(false);
      });

    return () => {
      stopFallbackSpeech();
      try {
        el.pause();
        el.removeAttribute('src');
        el.load();
      } catch (_) {}
      if (document.fullscreenElement && playerContainerRef.current?.contains(document.fullscreenElement)) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [persona?.id, stopFallbackSpeech]);

  // Measure whether transcript actually overflows 2 lines at current width
  useEffect(() => {
    if (!persona || !transcriptRef.current) return;
    const measure = () => {
      const node = transcriptRef.current;
      if (!node || transcriptExpanded) return;
      setIsTranscriptOverflowing(node.scrollHeight > node.clientHeight + 2 || introQuote.length > 110);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [persona, introQuote, transcriptExpanded]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      videoRef.current.muted = isMuted;
    }
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlayPause = () => {
    if (videoError) {
      if (isFallbackSpeaking) stopFallbackSpeech();
      else startFallbackSpeech();
      return;
    }
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      userPausedRef.current = false;
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      userPausedRef.current = true;
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleReplay = () => {
    if (videoError) {
      startFallbackSpeech();
      return;
    }
    const el = videoRef.current;
    if (!el) return;
    userPausedRef.current = false;
    setVideoError('');
    el.currentTime = 0;
    setCurrentTime(0);
    el.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  const handleSeekChange = (e) => {
    const el = videoRef.current;
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (el && Number.isFinite(nextTime)) {
      el.currentTime = nextTime;
    }
  };

  const handleToggleFullscreen = () => {
    const container = playerContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleRetryVideo = () => {
    const el = videoRef.current;
    if (!el || !persona?.previewVideoUrl) return;
    setVideoError('');
    setIsBuffering(true);
    el.src = persona.previewVideoUrl;
    el.load();
    el.play()
      .then(() => {
        setIsPlaying(true);
        setIsBuffering(false);
      })
      .catch(() => {
        setIsPlaying(false);
        setIsBuffering(false);
      });
  };

  const formatSec = (s) => {
    const total = Math.max(0, Math.floor(s || 0));
    const m = Math.floor(total / 60);
    const rem = total % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <AnimatePresence>
      {persona && (
        <motion.div
          key="preview-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="interviewer-preview-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0E1422]/80 backdrop-blur-md"
        >
          <motion.div
            key="preview-modal-card"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[960px] max-h-[90dvh] rounded-[20px] overflow-hidden border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] shadow-[0_24px_64px_rgba(2,6,23,0.48)] flex flex-col"
          >
            {/* Header: Name, Designation, Gemini Voice & Voice Characteristics, Close */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#DCE3EE] dark:border-[#303C50] flex items-start sm:items-center justify-between gap-3 shrink-0">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="interviewer-preview-title"
                    className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate"
                  >
                    {persona.name}
                  </h2>
                  {persona.badge && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F1F5F9] dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50]">
                      <Sparkles className="w-3 h-3 text-[#5064F5]" aria-hidden="true" />
                      <span>{persona.badge}</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#F1F5F9] dark:bg-[#1B2436] text-[#0F172A] dark:text-[#F8FAFC] font-medium border border-[#DCE3EE] dark:border-[#303C50]">
                    <Briefcase className="w-3 h-3 text-[#64748B] dark:text-[#A8B5CA]" aria-hidden="true" />
                    <span>{persona.title}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#5064F5]/10 text-[#5064F5] dark:text-[#809AFF] font-semibold border border-[#5064F5]/25">
                    <Mic className="w-3 h-3" aria-hidden="true" />
                    <span>Gemini Voice: {persona.geminiVoice}</span>
                  </span>

                  {persona.voiceLabel && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F1F5F9] dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50]">
                      {persona.voiceLabel}
                    </span>
                  )}
                </div>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close preview modal"
                className="w-9 h-9 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F1F5F9] dark:bg-[#1B2436] flex items-center justify-center text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/70 dark:hover:bg-[#222E45] cursor-pointer transition-colors duration-150 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Inner Content (guarantees complete modal fits within 90dvh on any device) */}
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
              {/* 16:9 1080p Interviewer Video Player */}
              <div
                ref={playerContainerRef}
                className="relative aspect-video w-full max-h-[52dvh] bg-[#0E1422] shrink-0 select-none"
              >
                {!videoError ? (
                  <>
                    <video
                      ref={videoRef}
                      poster={persona.avatarUrl || undefined}
                      playsInline
                      preload="auto"
                      onLoadStart={() => setIsBuffering(true)}
                      onWaiting={() => setIsBuffering(true)}
                      onCanPlay={(e) => {
                        setIsBuffering(false);
                        const v = e.currentTarget;
                        if (!userPausedRef.current && v.paused) {
                          v.muted = isMuted;
                          v.play().then(() => setIsPlaying(true)).catch(() => {});
                        }
                      }}
                      onPlaying={() => {
                        setIsBuffering(false);
                        setIsPlaying(true);
                      }}
                      onPause={() => setIsPlaying(false)}
                      onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                      onTimeUpdate={(e) => {
                        if (isSeeking) return;
                        const v = e.currentTarget;
                        setCurrentTime(v.currentTime || 0);
                        if (v.duration && Number.isFinite(v.duration)) {
                          setDuration(v.duration);
                        }
                      }}
                      onEnded={() => setIsPlaying(false)}
                      onError={() => {
                        setIsPlaying(false);
                        setIsBuffering(false);
                        setVideoError('Unable to load the 1080p introduction video for this interviewer.');
                      }}
                      className="w-full h-full object-contain"
                    />

                    {/* Buffering Spinner */}
                    {isBuffering && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0E1422]/40">
                        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#161D2E]/90 border border-[#303C50] text-xs font-medium text-[#F8FAFC] shadow-lg">
                          <Loader2 className="w-4 h-4 animate-spin text-[#5064F5]" aria-hidden="true" />
                          <span>Loading video...</span>
                        </div>
                      </div>
                    )}

                    {/* Center Play Trigger when paused & ready */}
                    {!isPlaying && !isBuffering && (
                      <button
                        type="button"
                        onClick={togglePlayPause}
                        aria-label="Play preview video"
                        className="absolute inset-0 flex items-center justify-center bg-[#0E1422]/30 hover:bg-[#0E1422]/20 transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
                      >
                        <motion.span
                          whileHover={{ scale: 1.06 }}
                          whileTap={{ scale: 0.96 }}
                          className="w-14 h-14 rounded-full bg-[#5064F5] hover:bg-[#4356E0] text-white flex items-center justify-center shadow-lg"
                        >
                          <Play className="w-6 h-6 ml-0.5" />
                        </motion.span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-b from-[#0E1422] to-[#161D2E] overflow-hidden">
                    <motion.div
                      animate={
                        isFallbackSpeaking
                          ? { y: [0, -2.5, 0.5, -1.5, 0], rotate: [0, -0.5, 0.4, -0.3, 0], scale: [1, 1.012, 1.004, 1.01, 1] }
                          : { y: [0, -1, 0], rotate: 0, scale: [1, 1.004, 1] }
                      }
                      transition={
                        isFallbackSpeaking
                          ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
                          : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
                      }
                      className="w-full h-full max-w-[460px] flex items-center justify-center"
                    >
                      <AIAvatar
                        key={persona.id}
                        personaId={persona.id}
                        interviewerName={persona.name}
                        state={isFallbackSpeaking ? 'speaking' : 'idle'}
                        isAudioPlaying={isFallbackSpeaking}
                        speechLevel={fallbackSpeechLevel}
                        activeViseme={fallbackViseme}
                        isSpeakerMuted={isMuted}
                        muteWebrtcAudio={true}
                        instanceId={`preview-modal-${persona.id}`}
                      />
                    </motion.div>
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#161D2E]/85 border border-[#303C50] text-[11px] font-medium text-[#CBD5E1] backdrop-blur-sm">
                      <Sparkles className="w-3 h-3 text-[#5064F5]" aria-hidden="true" />
                      <span>Animated Avatar Preview</span>
                    </div>
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => (isFallbackSpeaking ? stopFallbackSpeech() : startFallbackSpeech())}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold cursor-pointer shadow-lg"
                      >
                        {isFallbackSpeaking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isFallbackSpeaking ? 'Pause Voice' : 'Play Intro'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRetryVideo}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#1B2436]/90 hover:bg-[#243047] border border-[#303C50] text-[#E2E8F0] text-xs font-medium cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Retry Video</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Player Controls + Real Seek Scrubber */}
              <div className="px-4 sm:px-6 py-3.5 space-y-3 bg-[#F1F5F9] dark:bg-[#1B2436] border-t border-[#DCE3EE] dark:border-[#303C50] shrink-0">
                {/* Seek Bar + Elapsed / Total Time */}
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A8B5CA] tabular-nums w-10">
                    {formatSec(currentTime)}
                  </span>
                  <div className="relative flex-1 flex items-center">
                    <div className="w-full h-1.5 rounded-full bg-[#DCE3EE] dark:bg-[#303C50] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#5064F5]"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={duration > 0 ? duration : 100}
                      step={0.1}
                      value={currentTime}
                      disabled={Boolean(videoError) || duration <= 0}
                      onMouseDown={() => setIsSeeking(true)}
                      onTouchStart={() => setIsSeeking(true)}
                      onMouseUp={() => setIsSeeking(false)}
                      onTouchEnd={() => setIsSeeking(false)}
                      onChange={handleSeekChange}
                      aria-label="Seek preview video"
                      className="absolute inset-0 w-full h-5 opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    />
                  </div>
                  <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A8B5CA] tabular-nums w-10 text-right">
                    {formatSec(duration)}
                  </span>
                </div>

                {/* Action Row: Play/Pause, Replay, Volume, Fullscreen */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={togglePlayPause}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? 'Pause' : 'Play'}</span>
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={handleReplay}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer disabled:opacity-50 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Replay</span>
                    </motion.button>
                  </div>

                  {/* Volume + Fullscreen Controls */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? 'Unmute preview' : 'Mute preview'}
                      className="w-9 h-9 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
                    >
                      {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        if (val > 0 && isMuted) setIsMuted(false);
                      }}
                      aria-label="Preview volume"
                      className="w-20 sm:w-24 accent-[#5064F5] cursor-pointer"
                    />

                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                      className="w-9 h-9 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
                    >
                      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Transcript Section with Read More / Show Less */}
              <div className="px-4 sm:px-6 py-3.5 bg-white dark:bg-[#161D2E] border-t border-[#DCE3EE] dark:border-[#303C50] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#A8B5CA]">
                    Introduction Transcript
                  </span>
                  {isTranscriptOverflowing && (
                    <button
                      type="button"
                      onClick={() => setTranscriptExpanded((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5064F5] hover:text-[#4356E0] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] rounded px-1"
                    >
                      <span>{transcriptExpanded ? 'Show Less' : 'Read More'}</span>
                      {transcriptExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                <p
                  ref={transcriptRef}
                  className={`text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F8FAFC]/90 leading-relaxed ${
                    transcriptExpanded ? '' : 'line-clamp-2'
                  }`}
                >
                  “{introQuote}”
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/**
 * SkillVerse AI — AI Interviewer Selection Page
 */
export const InterviewerSelection = () => {
  const { config = {}, updateConfig, setStage, setInterviewerPersona } = useInterviewStore();

  const [personas, setPersonas] = useState(INTERVIEWER_PERSONAS);
  const [selectedId, setSelectedId] = useState(
    () => config.interviewerId || INTERVIEWER_PERSONAS[0]?.id || null
  );
  const [previewModalPersona, setPreviewModalPersona] = useState(null);

  const previewTriggerRef = useRef(null);

  // Stop any residual audio/speech streams on open/close/unmount
  const stopAllPreviews = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }, []);

  useEffect(() => {
    document.body.setAttribute('data-interview-sticky-bar', 'true');
    return () => {
      document.body.removeAttribute('data-interview-sticky-bar');
      stopAllPreviews();
    };
  }, [stopAllPreviews]);

  useEffect(() => {
    let mounted = true;
    interviewService.getInterviewerPersonas().then((remoteList) => {
      if (!mounted || !Array.isArray(remoteList) || remoteList.length === 0) return;
      const remoteMap = new Map(remoteList.map((item) => [item.id, item]));
      setPersonas(
        INTERVIEWER_PERSONAS.map((local) => {
          const remote = remoteMap.get(local.id);
          return remote ? { ...local, ...remote } : local;
        })
      );
    });
    return () => {
      mounted = false;
    };
  }, []);

  const selectedPersona = useMemo(() => {
    if (!selectedId) return null;
    return personas.find((p) => p.id === selectedId) || getInterviewerPersona(selectedId);
  }, [selectedId, personas]);

  const persistSelection = useCallback(
    (persona) => {
      if (!persona) return;
      if (setInterviewerPersona) {
        setInterviewerPersona(persona.id);
      }
      updateConfig({
        interviewerId: persona.id,
        interviewerName: persona.name,
        interviewerPersona: persona.id,
        avatarId: persona.id,
        interviewerVoice: persona.geminiVoice,
        interviewerTtsVoice: persona.voice,
        interviewerPreviewUrl: persona.previewVideoUrl,
      });
    },
    [setInterviewerPersona, updateConfig]
  );

  // Keep store synchronized with initial default selection
  useEffect(() => {
    if (selectedPersona && config.interviewerId !== selectedPersona.id) {
      persistSelection(selectedPersona);
    }
  }, [selectedPersona, config.interviewerId, persistSelection]);

  const handleSelectCard = (persona) => {
    setSelectedId(persona.id);
    persistSelection(persona);
  };

  const handleOpenPreview = (e, persona) => {
    if (e?.stopPropagation) e.stopPropagation();
    if (!persona) return;
    previewTriggerRef.current = e?.currentTarget || document.activeElement || null;
    stopAllPreviews();
    handleSelectCard(persona);
    setPreviewModalPersona(persona);
  };

  const handleClosePreview = useCallback(() => {
    stopAllPreviews();
    setPreviewModalPersona(null);
    const triggerEl = previewTriggerRef.current;
    previewTriggerRef.current = null;
    if (triggerEl && typeof triggerEl.focus === 'function') {
      requestAnimationFrame(() => {
        triggerEl.focus();
      });
    }
  }, [stopAllPreviews]);

  const handleBackToConfig = () => {
    handleClosePreview();
    setStage('configure');
  };

  const handleContinue = () => {
    if (!selectedPersona) return;
    handleClosePreview();
    persistSelection(selectedPersona);
    setStage('device-check');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full min-h-[calc(100vh-4rem)] bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC] transition-colors duration-200">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-36 sm:pb-32 space-y-6">
          {/* Top 3-Step Flow Header */}
          <InterviewFlowHeader
            currentStep={2}
            backLabel="Back to Configuration"
            onBack={handleBackToConfig}
            showRightBadge={false}
          />

          {/* Title Row + Actual Count Pill */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                Choose Your AI Interviewer
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A8B5CA] mt-1">
                Select an interviewer and preview their introduction.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs self-start sm:self-auto shrink-0 tabular-nums">
              <Users className="w-3.5 h-3.5 text-[#5064F5] dark:text-[#809AFF]" aria-hidden="true" />
              <span>{personas.length} Interviewers</span>
            </div>
          </div>

          {/* 20 Interviewer Cards Grid */}
          <div
            role="radiogroup"
            aria-label="AI Interviewer selection"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {personas.map((persona) => {
              const isSelected = selectedId === persona.id;

              return (
                <div
                  key={persona.id}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onClick={() => handleSelectCard(persona)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectCard(persona);
                    }
                  }}
                  className={`group relative flex flex-col rounded-[16px] overflow-hidden border transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] ${
                    isSelected
                      ? 'border-[#5064F5] dark:border-[#809AFF] bg-[#EAF0FF] dark:bg-[#202D4B] ring-1 ring-[#5064F5]/30 dark:ring-[#809AFF]/45 shadow-md'
                      : 'border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:border-[#5064F5]/45 dark:hover:border-[#809AFF]/50 hover:bg-[#F8FAFC] dark:hover:bg-[#222E45] shadow-2xs'
                  }`}
                >
                  <CompactPortrait persona={persona} isSelected={isSelected} />

                  <div className="px-3.5 py-3 flex items-center justify-between gap-2.5 border-t border-[#DCE3EE]/70 dark:border-[#303C50]/70">
                    <span className="text-[13.5px] sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate min-w-0">
                      {persona.name}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => handleOpenPreview(e, persona)}
                      aria-label={`Preview ${persona.name}`}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[10px] text-xs font-semibold border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#EAF0FF] dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 dark:hover:border-[#809AFF]/60 hover:text-[#5064F5] dark:hover:text-[#809AFF] transition-colors duration-150 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
                    >
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sticky Bottom Action Bar (Matching Reference Layout) */}
        <div className="fixed bottom-3 sm:bottom-4 inset-x-0 z-30 px-4 sm:px-6 lg:px-8 pointer-events-none">
          <div className="max-w-[1380px] mx-auto pointer-events-auto rounded-[16px] border border-[#DCE3EE] dark:border-[#303C50] bg-white/95 dark:bg-[#161D2E]/95 backdrop-blur-md shadow-[0_10px_30px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] px-3.5 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Selected Interviewer Summary */}
            <div className="flex items-center gap-3 min-w-0">
              {selectedPersona?.avatarUrl ? (
                <img
                  src={selectedPersona.avatarUrl}
                  alt={selectedPersona.name}
                  className="w-11 h-11 rounded-[10px] object-cover border border-[#DCE3EE] dark:border-[#303C50] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] flex items-center justify-center text-[#64748B] dark:text-[#A8B5CA] shrink-0">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm sm:text-[15px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {selectedPersona ? selectedPersona.name : 'No interviewer selected'}
                  </span>
                  {selectedPersona && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#EAF0FF] dark:bg-[#202D4B] text-[#5064F5] dark:text-[#809AFF] border border-[#5064F5]/30 dark:border-[#809AFF]/40 shrink-0">
                      Selected
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] truncate mt-0.5">
                  {selectedPersona
                    ? selectedPersona.style || selectedPersona.title
                    : 'Choose an interviewer from the gallery above to continue.'}
                </p>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center gap-2.5 sm:shrink-0">
              <button
                type="button"
                disabled={!selectedPersona}
                onClick={(e) => handleOpenPreview(e, selectedPersona)}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] text-xs sm:text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 dark:hover:border-[#809AFF]/50 transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                disabled={!selectedPersona}
                onClick={handleContinue}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-xs sm:text-[13px] font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] ${
                  selectedPersona
                    ? 'bg-[#5064F5] hover:bg-[#4356E0] text-white shadow-sm cursor-pointer active:scale-[0.99]'
                    : 'bg-[#5064F5]/35 text-white/60 cursor-not-allowed'
                }`}
              >
                <span>Continue to System Check</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Premium 1080p Video Preview Modal */}
        <InterviewerPreviewModal
          persona={previewModalPersona}
          language={config.language || 'English'}
          onClose={handleClosePreview}
        />
      </div>
    </MotionConfig>
  );
};

export default InterviewerSelection;
