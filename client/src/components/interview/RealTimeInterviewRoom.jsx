import { followStreamSpeech } from '../../utils/followStreamSpeech';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  PhoneOff,
  Clock,
  ArrowRight,
  Code2,
  RotateCcw,
  Maximize2,
  Minimize2,
  Settings2,
  Send,
  Trash2,
  AlertTriangle,
  Wifi,
  WifiOff,
  Sparkles,
  Loader2,
  X,
  SkipForward,
  Lightbulb,
  GraduationCap,
  CheckCircle2,
} from 'lucide-react';
import { Room } from 'livekit-client';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { useSkillioCapabilities } from '../../services/skillioCapabilityRegistry';
import { interviewService } from '../../services/interviewService';
import { api } from '../../services/api';
import { auth } from '../../services/firebase';
import { getInterviewerPersona, buildStandardizedIntro, buildQuestionTransition } from '../../data/interviewerPersonas';
import { useCandidateMonitoring } from '../../hooks/useCandidateMonitoring';
import { interviewIntent, recoveryPrompt } from '../../utils/interviewTurn';
import { AIAvatar } from './AIAvatar';
import { InterviewCodingPanel } from './InterviewCodingPanel';
import { DatasetEmptyState } from './DatasetEmptyState';
import {
  buildAudioAlignedTimeline,
  buildTextTimedTimeline,
  findCharCueTime,
} from '../../utils/wordLipSync';

const EXPRESSIONS = ['Neutral', 'Friendly', 'Curious', 'Encouraging', 'Serious', 'Empathetic'];

const pickBrowserVoiceForPersona = (persona, langCode = 'en-IN') => {
  if (typeof window === 'undefined' || !window.speechSynthesis?.getVoices) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const langPrefix = String(langCode || 'en').slice(0, 2).toLowerCase();
  const isFemale = String(persona?.gender || '').toLowerCase() === 'female';
  const femaleHints = /(female|woman|neerja|swara|heera|kalpana|zira|aria|jenny|samantha|victoria|karen|veena|lekha|priya|aditi|raveena)/i;
  const maleHints = /(\bmale\b|\bman\b|prabhat|ravi|hemant|madhur|david|mark|daniel|alex|guy|ryan|rishabh|arjun)/i;
  const neuralHints = /(natural|neural|online|google)/i;

  const langPool = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith(langPrefix));
  const pool = langPool.length > 0 ? langPool : voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('en'));
  const targetPool = pool.length > 0 ? pool : voices;
  const genderInTarget = targetPool.filter((v) => (isFemale ? femaleHints.test(v.name) : maleHints.test(v.name)));
  const genderInAll = voices.filter((v) => (isFemale ? femaleHints.test(v.name) : maleHints.test(v.name)));

  return (
    genderInTarget.find((v) => neuralHints.test(v.name)) ||
    genderInTarget[0] ||
    genderInAll.find((v) => neuralHints.test(v.name)) ||
    genderInAll[0] ||
    targetPool.find((v) => neuralHints.test(v.name)) ||
    targetPool[0]
  );
};

const formatClock = (secs) => {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
};

export const RealTimeInterviewRoom = () => {
  const {
    config = {},
    activeSession,
    currentQuestionIndex,
    candidateTranscripts = [],
    advanceQuestion,
    recordAnswerTurn,
    recordCodeSubmission,
    finishInterview,
    markIntroDelivered,
    setStage,
    isEvaluating,
    isCodingWorkspaceOpen,
    setCodingWorkspaceOpen,
  } = useInterviewStore();

  const questions = useMemo(() => {
    if (Array.isArray(activeSession?.questions) && activeSession.questions.length > 0) {
      return activeSession.questions;
    }
    return [];
  }, [activeSession?.questions]);

  const currentQuestion = questions[currentQuestionIndex] || null;
  const hasQuestions = questions.length > 0;
  const interviewId = activeSession?.interviewId || 'active_session';

  // Coding challenges strictly excluded for Core, Resume, and HR
  const isCodingAllowed =
    Boolean(config.codingRound) &&
    config.track !== 'core' &&
    config.track !== 'resume' &&
    config.interviewType !== 'HR';

  // Media & UI states
  const [isMicMuted, setIsMicMuted] = useState(config.audioEnabled === false);
  const [isVideoMuted, setIsVideoMuted] = useState(config.videoEnabled === false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [isDictationActive, setIsDictationActive] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isStageFullscreen, setIsStageFullscreen] = useState(false);
  const [showDeviceSettings, setShowDeviceSettings] = useState(false);
  const [isConfirmingEnd, setIsConfirmingEnd] = useState(false);
  const [needsAudioResume, setNeedsAudioResume] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [proctoringAlert, setProctoringAlert] = useState(null);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Avatar & AI turn states: 'idle' | 'greeting' | 'speaking' | 'listening' | 'thinking' | 'closing' | 'reconnecting'
  const [avatarState, setAvatarState] = useState('idle');
  const [avatarExpression, setAvatarExpression] = useState('Friendly');
  const [avatarVideoUrl, setAvatarVideoUrl] = useState(null);
  const [avatarMode, setAvatarMode] = useState('voice-only');
  const [webrtcStream, setWebrtcStream] = useState(null);
  const [webrtcMeta, setWebrtcMeta] = useState(null);
  const webrtcStreamRef = useRef(null);
  const webrtcMetaRef = useRef(null);
  const activeAudioBlobUrlRef = useRef(null);
  const liveTalkingSessionRef = useRef(null);
  const liveTalkingReadyPromiseRef = useRef(null);
  const offeredRetryRef = useRef(false);
  const nextFeedbackRef = useRef('');
  const [followUpPrompt, setFollowUpPrompt] = useState('');
  const [coachingFeedback, setCoachingFeedback] = useState(null);
  const [trainingMode, setTrainingMode] = useState(config.trainingMode !== false);
  const [isSubmittingTurn, setIsSubmittingTurn] = useState(false);
  const [isInterviewPaused, setIsInterviewPaused] = useState(false);

  // Answer & live transcription state
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState(config.videoDeviceId || '');
  const [selectedAudioId, setSelectedAudioId] = useState(config.audioDeviceId || '');
  const [localStream, setLocalStream] = useState(null);
  const [mediaNonce, setMediaNonce] = useState(0);
  const [resumePlayNonce, setResumePlayNonce] = useState(0);
  const [sttFallbackActive, setSttFallbackActive] = useState(false);

  // Timers
  const totalDurationSecs = Math.max(20, Number(config.duration) || 30) * 60;
  const [sessionTimeLeft, setSessionTimeLeft] = useState(totalDurationSecs);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const perQuestionSecs = currentQuestion?.isCoding && isCodingAllowed ? 420 : 240;
  const [questionTimeLeft, setQuestionTimeLeft] = useState(perQuestionSecs);

  // Refs for cleanup & atomic guards
  const roomContainerRef = useRef(null);
  const videoRef = useRef(null);
  const fullscreenVideoRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);
  const audioElRef = useRef(null);
  const pendingAudioRef = useRef(null);
  const lastSpokenTextRef = useRef('');
  const lastSpeechStartMsRef = useRef(0);
  const introDeliveredRef = useRef(Boolean(activeSession?.introDelivered));
  const silencePromptedForQRef = useRef(-1);
  const textareaRef = useRef(null);
  const isFinalizingRef = useRef(false);
  const isAdvancingRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const narrationNonceRef = useRef(0);
  const lastSpokenQuestionRef = useRef('');
  const speechAudioCtxRef = useRef(null);
  const speechRafRef = useRef(null);
  const speechDecayTimerRef = useRef(null);
  const lipTimelineRef = useRef(null);
  const lipSyncRef = useRef({
    audioEl: null,
    timeline: null,
    textTimeline: null,
    ttsStartedAtMs: 0,
    boundaryOffsetSec: 0,
  });
  const visemeBoundaryTimersRef = useRef([]);
  const lastVisemeRef = useRef('REST');
  const lastAudioLevelRef = useRef(0);
  const latestInterimRef = useRef('');
  const speechWatchdogRef = useRef(null);
  const lastCandidateActivityAtRef = useRef(Date.now());
  const hintLoopCountForQRef = useRef(0);
  const hintLoopQIdxRef = useRef(-1);
  const autoHintInFlightRef = useRef(false);
  const lastStrictWarnIdRef = useRef('');
  const lastStrictSpeechAtRef = useRef(0);
  const handleRequestCoachHintRef = useRef(null);
  const handleSubmitAndAdvanceRef = useRef(null);
  const handleVoiceCueRef = useRef(null);

  const activePersona = useMemo(
    () =>
      getInterviewerPersona(
        config.interviewerId ||
        config.interviewerPersona ||
        activeSession?.interviewerPersona?.id ||
        'ananya-deshmukh'
      ),
    [config.interviewerId, config.interviewerPersona, activeSession?.interviewerPersona?.id]
  );

  useEffect(() => {
    let cancelled = false;
    const avatarId = activePersona.museTalkAvatarId || activePersona.id;
    let resolveReady;
    liveTalkingReadyPromiseRef.current = new Promise((r) => {
      resolveReady = r;
    });
    const connectTimer = setTimeout(() => {
      if (cancelled) {
        resolveReady?.(null);
        return;
      }
      console.info('[Wav2LipPipeline] connecting WebRTC', { avatarId });
      const attemptConnect = (attempt = 0) =>
        interviewService
          .connectLiveTalkingWebRTC({
            avatarId,
            onStream: (stream, meta) => {
              if (!cancelled) {
                const prevStream = webrtcStreamRef.current;
                if (prevStream && prevStream.id !== stream.id) {
                  prevStream.getTracks().forEach((t) => { try { t.stop(); } catch (_) { } });
                }
                const nextMeta = meta || {
                  sessionid: liveTalkingSessionRef.current?.sessionid || null,
                  backend: liveTalkingSessionRef.current?.backend || 'local',
                  engine: liveTalkingSessionRef.current?.engine || 'wav2lip256_webrtc',
                  avatar: liveTalkingSessionRef.current?.avatar || avatarId,
                  personaId: avatarId,
                  streamId: stream.id,
                  videoTrackId: stream.getVideoTracks()[0]?.id || null,
                  audioTrackId: stream.getAudioTracks()[0]?.id || null,
                };
                webrtcStreamRef.current = stream;
                webrtcMetaRef.current = nextMeta;
                console.info('[Wav2LipPipeline] WebRTC stream active', nextMeta);
                setWebrtcStream(stream);
                setWebrtcMeta(nextMeta);
              }
            },
          })
          .then((conn) => {
            if (cancelled) {
              conn?.close?.();
              resolveReady?.(null);
              return;
            }
            liveTalkingSessionRef.current = conn;
            console.info('[Wav2LipPipeline] WebRTC session ready', { avatarId, sessionid: conn?.sessionid });
            resolveReady?.(conn);
          })
          .catch((err) => {
            if (!cancelled && attempt === 0) {
              console.warn('[Wav2LipPipeline] WebRTC attempt 1 failed, retrying in 1.5s:', err?.message || err);
              setTimeout(() => {
                if (!cancelled) attemptConnect(1);
              }, 1500);
              return;
            }
            if (!cancelled) {
              console.warn('[Wav2LipPipeline] WebRTC unavailable, using fallback:', err?.message || err);
              webrtcStreamRef.current = null;
              webrtcMetaRef.current = null;
              setWebrtcStream(null);
              setWebrtcMeta(null);
            }
            resolveReady?.(null);
          });
      attemptConnect(0);
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(connectTimer);
      resolveReady?.(null);
      liveTalkingReadyPromiseRef.current = null;
      liveTalkingSessionRef.current?.close?.();
      liveTalkingSessionRef.current = null;
      webrtcStreamRef.current = null;
      webrtcMetaRef.current = null;
      setWebrtcStream(null);
      setWebrtcMeta(null);
    };
  }, [activePersona.id, activePersona.museTalkAvatarId]);

  const monitoring = useCandidateMonitoring({
    videoRef,
    isVideoMuted,
    enabled: !import.meta.env?.DEV && !isVideoMuted && hasQuestions,
  });

  useEffect(() => {
    monitoring.resetQuestionReminder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionIndex]);

  // Keep speaking ref synced so SpeechRecognition never transcribes AI voice
  useEffect(() => {
    isSpeakingRef.current =
      avatarState === 'speaking' || avatarState === 'greeting' || avatarState === 'closing';
  }, [avatarState]);

  // Hide overlapping floating assistant FAB on mobile inside live interview & sync native Fullscreen Esc key
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.dataset.interviewRoomActive = 'true';
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      delete document.body.dataset.interviewRoomActive;
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // Re-attach local camera stream cleanly when entering/exiting Stage Fullscreen modal
  useEffect(() => {
    if (!streamRef.current || isVideoMuted) return;
    if (isStageFullscreen && fullscreenVideoRef.current) {
      fullscreenVideoRef.current.srcObject = streamRef.current;
      fullscreenVideoRef.current.play?.().catch(() => { });
    } else if (!isStageFullscreen && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => { });
    }
  }, [isStageFullscreen, isVideoMuted, localStream]);

  // Network connectivity listener
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => {
      setIsOnline(false);
      setAvatarState('reconnecting');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Restore unsent draft answer on mount/question change (strictly isolated per user & session)
  const ownerScope = auth?.currentUser?.uid || config.studentId || 'guest';
  const draftStorageKey = `skillverse_draft_${ownerScope}_${interviewId}_${currentQuestionIndex}`;
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(draftStorageKey);
      if (savedDraft) setCandidateAnswer(savedDraft);
      else setCandidateAnswer('');
    } catch {
      setCandidateAnswer('');
    }
    setInterimTranscript('');
    setFollowUpPrompt('');
    setCoachingFeedback(null);
    offeredRetryRef.current = false;
    setQuestionTimeLeft(perQuestionSecs);
    isAdvancingRef.current = false;
  }, [draftStorageKey, perQuestionSecs]);

  // Persist draft locally to protect against connection drops
  useEffect(() => {
    try {
      if (candidateAnswer) {
        localStorage.setItem(draftStorageKey, candidateAnswer);
      } else {
        localStorage.removeItem(draftStorageKey);
      }
    } catch (_) { }
  }, [candidateAnswer, draftStorageKey]);

  // Auto-expand textarea height cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(220, Math.max(108, el.scrollHeight))}px`;
  }, [candidateAnswer]);

  const livekitRoomRef = useRef(null);
  const prefetchCacheRef = useRef(new Map());
  const speechEndTimerRef = useRef(null);

  const revokeBlobUrlSafe = (url) => {
    if (typeof url === 'string' && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  const cleanupActiveAudio = useCallback(() => {
    if (audioElRef.current) {
      const el = audioElRef.current;
      el.onplaying = null;
      el.onended = null;
      el.onerror = null;
      try {
        el.pause();
        el.removeAttribute('src');
        el.load();
      } catch (_) { }
      audioElRef.current = null;
    }
    if (activeAudioBlobUrlRef.current) {
      revokeBlobUrlSafe(activeAudioBlobUrlRef.current);
      activeAudioBlobUrlRef.current = null;
    }
    if (pendingAudioRef.current) {
      if (pendingAudioRef.current.url) revokeBlobUrlSafe(pendingAudioRef.current.url);
      pendingAudioRef.current = null;
    }
  }, []);

  const clearBoundaryTimers = useCallback(() => {
    if (visemeBoundaryTimersRef.current.length > 0) {
      visemeBoundaryTimersRef.current.forEach((id) => clearTimeout(id));
      visemeBoundaryTimersRef.current = [];
    }
  }, []);

  const stopSpeechMeter = useCallback(() => {
    if (speechRafRef.current) {
      cancelAnimationFrame(speechRafRef.current);
      speechRafRef.current = null;
    }
    if (speechDecayTimerRef.current) {
      clearTimeout(speechDecayTimerRef.current);
      speechDecayTimerRef.current = null;
    }
    if (speechWatchdogRef.current) {
      clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }
    clearBoundaryTimers();
    lipTimelineRef.current = null;
    lipSyncRef.current = {
      audioEl: null,
      timeline: null,
      textTimeline: null,
      ttsStartedAtMs: 0,
      boundaryOffsetSec: 0,
    };
    lastVisemeRef.current = 'REST';
  }, [clearBoundaryTimers]);

  // Zero-lag audio lip tracker: AIAvatar's internal rAF reads lipSyncRef directly (never re-renders parent 60fps)
  const startSpeechMeterForAudio = useCallback((audio, text = '') => {
    if (speechRafRef.current) {
      cancelAnimationFrame(speechRafRef.current);
      speechRafRef.current = null;
    }
    if (!audio) return;
    lipSyncRef.current = {
      audioEl: audio,
      timeline: lipTimelineRef.current || null,
      textTimeline: lipTimelineRef.current ? null : buildTextTimedTimeline(text, 0.98),
      ttsStartedAtMs: 0,
      boundaryOffsetSec: 0,
    };
  }, []);

  const stopAllMedia = useCallback(() => {
    narrationNonceRef.current += 1;
    pendingAudioRef.current = null;
    for (const turn of prefetchCacheRef.current.values()) turn.then(result => revokeBlobUrlSafe(result?.videoUrl));
    prefetchCacheRef.current.clear();
    stopSpeechMeter();
    if (speechAudioCtxRef.current && speechAudioCtxRef.current.state !== 'closed') {
      speechAudioCtxRef.current.close().catch(() => { });
      speechAudioCtxRef.current = null;
    }
    if (livekitRoomRef.current) {
      try { livekitRoomRef.current.disconnect(); } catch (_) { }
      livekitRoomRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLocalStream(null);
    if (rafRef.current) {
      clearInterval(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => { });
      audioCtxRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) { }
      recognitionRef.current = null;
    }
    if (speechEndTimerRef.current) {
      clearTimeout(speechEndTimerRef.current);
      speechEndTimerRef.current = null;
    }
    cleanupActiveAudio();
    if (liveTalkingSessionRef.current?.sessionid) {
      interviewService.interruptLiveTalking({ sessionid: liveTalkingSessionRef.current.sessionid });
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, [cleanupActiveAudio, stopSpeechMeter]);

  // Initialize candidate camera + mic stream & Web Audio waveform (StrictMode-safe + independent fallback)
  useEffect(() => {
    let mounted = true;

    const acquireMedia = async () => {
      const videoCfg = selectedVideoId ? { deviceId: { ideal: selectedVideoId } } : { width: 640, height: 480 };
      const audioCfg = selectedAudioId ? { deviceId: { ideal: selectedAudioId } } : true;
      try {
        return await navigator.mediaDevices.getUserMedia({ video: videoCfg, audio: audioCfg });
      } catch (_) {
        const merged = new MediaStream();
        try {
          const vs = await navigator.mediaDevices.getUserMedia({ video: videoCfg, audio: false });
          vs.getVideoTracks().forEach((t) => merged.addTrack(t));
        } catch (_) { }
        try {
          const as = await navigator.mediaDevices.getUserMedia({ video: false, audio: audioCfg });
          as.getAudioTracks().forEach((t) => merged.addTrack(t));
        } catch (_) { }
        if (merged.getTracks().length === 0) throw new Error('No camera or microphone stream available');
        return merged;
      }
    };

    const initMedia = async () => {
      if (!navigator?.mediaDevices?.getUserMedia) return;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      try {
        const mediaStream = await acquireMedia();
        if (!mounted) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = mediaStream;
        mediaStream.getVideoTracks().forEach((t) => { t.enabled = !isVideoMuted; });
        mediaStream.getAudioTracks().forEach((t) => { t.enabled = !isMicMuted; });
        setLocalStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play?.().catch(() => { });
        }

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && mediaStream.getAudioTracks().length > 0) {
          const ctx = new AudioCtx();
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => { });
          }
          audioCtxRef.current = ctx;
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyserRef.current = analyser;
          ctx.createMediaStreamSource(mediaStream).connect(analyser);

          const buf = new Uint8Array(analyser.frequencyBinCount);
          rafRef.current = setInterval(() => {
            let nextLevel = 0;
            if (analyserRef.current && !isMicMuted && !isSpeakingRef.current) {
              analyserRef.current.getByteFrequencyData(buf);
              let sum = 0;
              for (let i = 0; i < buf.length; i++) sum += buf[i];
              nextLevel = Math.min(100, Math.round((sum / buf.length / 128) * 100));
            }
            if (
              nextLevel !== lastAudioLevelRef.current &&
              (nextLevel === 0 || lastAudioLevelRef.current === 0 || Math.abs(nextLevel - lastAudioLevelRef.current) >= 4)
            ) {
              lastAudioLevelRef.current = nextLevel;
              setAudioLevel(nextLevel);
            }
          }, 160);
        }

      } catch (_) {
        setIsVideoMuted(true);
      } finally {
        try {
          const devs = await navigator.mediaDevices.enumerateDevices();
          if (mounted) {
            setVideoDevices(devs.filter((d) => d.kind === 'videoinput'));
            setAudioDevices(devs.filter((d) => d.kind === 'audioinput'));
          }
        } catch (_) { }
      }
    };

    const initTimer = setTimeout(() => {
      if (mounted) initMedia();
    }, 250);
    return () => {
      mounted = false;
      clearTimeout(initTimer);
      stopAllMedia();
    };
  }, [selectedVideoId, selectedAudioId, mediaNonce, stopAllMedia]);

  // Keep candidate PiP <video> bound whenever it mounts or layout changes
  useEffect(() => {
    if (videoRef.current && localStream && !isVideoMuted) {
      if (videoRef.current.srcObject !== localStream) {
        videoRef.current.srcObject = localStream;
      }
      videoRef.current.play?.().catch(() => { });
    }
  }, [localStream, isVideoMuted, hasQuestions, isFullscreen, isCodingWorkspaceOpen]);

  // Connect WebRTC LiveKit room using cloned tracks (prevents StrictMode cleanup from stopping localStream camera/mic)
  useEffect(() => {
    if (!hasQuestions || !interviewId || !localStream) return undefined;
    let cancelled = false;
    let room = null;
    const clonedTracks = [];

    const connectWebRTC = async () => {
      try {
        const lk = await interviewService.getLiveKitToken({
          roomName: interviewId,
          participantName: config.candidateName || 'Candidate',
          participantId: ownerScope,
        });
        if (cancelled || !lk?.token || !lk?.url) return;
        room = new Room({ adaptiveStream: true, dynacast: true });
        livekitRoomRef.current = room;
        await room.connect(lk.url, lk.token);
        if (cancelled) {
          room.disconnect();
          return;
        }
        const sourceTracks = [...localStream.getAudioTracks(), ...localStream.getVideoTracks()];
        for (const track of sourceTracks) {
          if (track.readyState === 'live') {
            const cloned = track.clone();
            clonedTracks.push(cloned);
            await room.localParticipant.publishTrack(cloned, { stopOnUnpublish: true }).catch(() => { });
          }
        }
      } catch (_) { }
    };

    const connectTimer = setTimeout(() => {
      if (!cancelled) connectWebRTC();
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(connectTimer);
      clonedTracks.forEach((t) => {
        try { t.stop(); } catch (_) { }
      });
      if (room) {
        try { room.disconnect(); } catch (_) { }
        if (livekitRoomRef.current === room) livekitRoomRef.current = null;
      }
    };
  }, [hasQuestions, interviewId, localStream, config.candidateName, ownerScope]);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => { t.enabled = !isVideoMuted; });
      streamRef.current.getAudioTracks().forEach((t) => { t.enabled = !isMicMuted; });
    }
  }, [isVideoMuted, isMicMuted]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.muted = isSpeakerMuted;
    }
  }, [isSpeakerMuted]);

  const stopInterviewerSpeech = useCallback(() => {
    narrationNonceRef.current += 1;
    if (speechEndTimerRef.current) {
      clearTimeout(speechEndTimerRef.current);
      speechEndTimerRef.current = null;
    }
    stopSpeechMeter();
    cleanupActiveAudio();
    if (liveTalkingSessionRef.current?.sessionid) {
      interviewService.interruptLiveTalking({ sessionid: liveTalkingSessionRef.current.sessionid });
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setAvatarVideoUrl((prev) => {
      revokeBlobUrlSafe(prev);
      return null;
    });
    setIsAudioPlaying(false);
    setAvatarState('listening');
  }, [stopSpeechMeter, cleanupActiveAudio]);

  const fetchAvatarTurnCached = useCallback(
    (text) => {
      const clean = String(text || '').trim();
      const avatarId = activePersona.museTalkAvatarId || activePersona.id;
      const cacheKey = `${avatarId}:${clean}`;
      const existing = prefetchCacheRef.current.get(cacheKey);
      if (existing) {
        prefetchCacheRef.current.delete(cacheKey);
        return existing;
      }
      return interviewService.renderAvatarTurn({
        avatarId,
        text: clean,
        voice: activePersona.ttsVoice || activePersona.voice,
        geminiVoice: activePersona.geminiVoice,
      });
    },
    [activePersona]
  );

  const prefetchQuestionTurn = useCallback(
    (text) => {
      const clean = String(text || '').trim();
      if (!clean) return;
      const avatarId = activePersona.museTalkAvatarId || activePersona.id;
      const cacheKey = `${avatarId}:${clean}`;
      if (prefetchCacheRef.current.has(cacheKey)) return;
      // Render from the same audio that will play if the GPU misses the deadline.
      const voice = activePersona.ttsVoice || activePersona.voice;
      const audio = interviewService.prefetchSpeechAudio(clean, voice, activePersona.geminiVoice);
      // The live server shares the TTS cache. Skip offline rendering for a connected stream.
      if (liveTalkingSessionRef.current?.sessionid) return;
      const promise = interviewService.getAvatarStatus().then(async ({ available }) => {
        if (!available) return null;
        const url = await audio;
        if (!url || !prefetchCacheRef.current.has(cacheKey)) return null;
        const blob = await (await fetch(url)).blob();
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        const turn = await interviewService.renderAvatarTurn({
          avatarId, text: clean, voice, geminiVoice: activePersona.geminiVoice,
          audioBase64: data.split(',')[1],
          audioFormat: blob.type.includes('wav') ? 'wav' : 'mp3',
        });
        revokeBlobUrlSafe(turn?.audioUrl);
        return turn;
      }).catch(() => null);
      prefetchCacheRef.current.set(cacheKey, promise);
      if (prefetchCacheRef.current.size > 4) {
        const oldestKey = prefetchCacheRef.current.keys().next().value;
        prefetchCacheRef.current.get(oldestKey).then(turn => revokeBlobUrlSafe(turn?.videoUrl));
        prefetchCacheRef.current.delete(oldestKey);
      }
    },
    [activePersona]
  );

  // Narrate immediately (< 1.5s latency) via fast Gemini Voice + real-time lip motion, or cached MuseTalk clip if ready
  const narrateText = useCallback(async (text, nextState = 'speaking') => {
    if (!text || isSpeakerMuted) {
      setIsAudioPlaying(false);
      setAvatarState('listening');
      return;
    }

    const clean = String(text || '').trim();
    if (!clean) return;
    const prevSpoken = lastSpokenTextRef.current;
    const nowTs = Date.now();
    if (prevSpoken === clean && nowTs - (lastSpeechStartMsRef.current || 0) < 3000) {
      return;
    }

    const nonce = narrationNonceRef.current + 1;
    narrationNonceRef.current = nonce;
    lastSpokenTextRef.current = clean;
    lastSpeechStartMsRef.current = nowTs;
    pendingAudioRef.current = null;
    if (speechEndTimerRef.current) {
      clearTimeout(speechEndTimerRef.current);
      speechEndTimerRef.current = null;
    }
    setNeedsAudioResume(false);
    // Start with word timing and align pauses to the actual waveform once
    // decoded, including when WebRTC stops mid-turn.
    const prepareLipTimeline = async (url, words) => {
      lipTimelineRef.current = null;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!speechAudioCtxRef.current || speechAudioCtxRef.current.state === 'closed') {
          speechAudioCtxRef.current = new AudioCtx();
        }
        const ctx = speechAudioCtxRef.current;
        const response = await fetch(url);
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        if (narrationNonceRef.current !== nonce) return;
        const aligned = buildAudioAlignedTimeline(words, buffer);
        lipTimelineRef.current = aligned;
        if (lipSyncRef.current?.audioEl) lipSyncRef.current.timeline = aligned;
      } catch {
        // Text cues remain available when audio decoding isn't supported.
      }
    };
    setAvatarVideoUrl(prev => {
      revokeBlobUrlSafe(prev);
      return null;
    });
    const wasPlaying = Boolean(audioElRef.current || isAudioPlaying);
    setIsAudioPlaying(false);
    stopSpeechMeter();
    cleanupActiveAudio();
    if (wasPlaying && liveTalkingSessionRef.current?.sessionid) {
      await interviewService.interruptLiveTalking({ sessionid: liveTalkingSessionRef.current.sessionid }).catch(() => { });
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    setAvatarState(nextState);
    setAvatarExpression(currentQuestionIndex === 0 ? 'Friendly' : 'Curious');

    try {
      const avatarId = activePersona.museTalkAvatarId || activePersona.id;
      const cacheKey = `${avatarId}:${clean}`;

      // -1. Instant MuseTalk v1.5 MP4 if pre-rendered in background (exact preview quality & 0ms lip-to-audio sync)
      const cachedTurnPromise = prefetchCacheRef.current.get(cacheKey);
      if (cachedTurnPromise && liveTalkingSessionRef.current?.sessionid) {
        prefetchCacheRef.current.delete(cacheKey);
        cachedTurnPromise.then(turn => revokeBlobUrlSafe(turn?.videoUrl));
      } else if (cachedTurnPromise) {
        prefetchCacheRef.current.delete(cacheKey);
        const cachedTurn = await Promise.race([
          cachedTurnPromise.catch(() => null),
          new Promise(resolve => setTimeout(resolve, 1200, null)),
        ]);
        if (!cachedTurn) cachedTurnPromise.then(turn => revokeBlobUrlSafe(turn?.videoUrl)).catch(() => { });
        if (narrationNonceRef.current !== nonce) {
          revokeBlobUrlSafe(cachedTurn?.videoUrl);
          return;
        }
        if (cachedTurn?.mode === 'musetalk' && cachedTurn?.videoUrl) {
          interviewService.consumePrefetchedSpeechAudio(clean, activePersona.ttsVoice || activePersona.voice,
            activePersona.geminiVoice)?.then(revokeBlobUrlSafe);
          setAvatarMode('musetalk');
          setAvatarVideoUrl((prev) => {
            revokeBlobUrlSafe(prev);
            return cachedTurn.videoUrl;
          });
          setIsAudioPlaying(true);
          return;
        }
      }

      // 0. Real-Time Wav2Lip256 + LivePortrait WebRTC streaming (preserves real LivePortrait head/eyes + neural lips)
      if (!liveTalkingSessionRef.current?.sessionid && liveTalkingReadyPromiseRef.current) {
        await Promise.race([
          liveTalkingReadyPromiseRef.current,
          new Promise((r) => setTimeout(r, 1200)),
        ]);
      }
      if (narrationNonceRef.current !== nonce) return;
      if (liveTalkingSessionRef.current?.sessionid) {
        const sessionMeta = webrtcMetaRef.current;
        const activeBackend = sessionMeta?.backend || liveTalkingSessionRef.current?.backend || 'local';
        setAvatarMode(activeBackend === 'remote' ? 'musetalk_remote' : 'wav2lip256');
        const tSpeak0 = performance.now();
        let lastErr = null;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            const res = await interviewService.speakLiveTalking({
              sessionid: liveTalkingSessionRef.current.sessionid,
              text: clean,
              voice: activePersona.ttsVoice || activePersona.voice,
              geminiVoice: activePersona.geminiVoice,
              interrupt: false,
            });
            console.info('[Wav2LipPipeline] speakLiveTalking streamed', {
              avatarId,
              geminiVoice: activePersona.geminiVoice,
              sessionid: liveTalkingSessionRef.current.sessionid,
              mode: res?.mode,
              latencyMs: Math.round(performance.now() - tSpeak0),
              audioBytes: res?.audioBytes,
              ext: res?.ext,
            });
            if (narrationNonceRef.current !== nonce) return;

            if (!res?.audioBase64) {
              lastErr = new Error('Missing synchronized audio');
              break;
            }
            const binStr = atob(res.audioBase64);
            const bytes = new Uint8Array(binStr.length);
            for (let idx = 0; idx < binStr.length; idx += 1) {
              bytes[idx] = binStr.charCodeAt(idx);
            }
            interviewService.consumePrefetchedSpeechAudio(clean, activePersona.ttsVoice || activePersona.voice,
              activePersona.geminiVoice)?.then(revokeBlobUrlSafe);
            const stream = liveTalkingSessionRef.current?.stream || webrtcStreamRef.current;
            if (stream?.getAudioTracks().length) {
              setIsAudioPlaying(true);
              try {
                let duration = res.durationMs;
                if (!duration) {
                  const ctx = speechAudioCtxRef.current ??= new AudioContext();
                  duration = (await ctx.decodeAudioData(bytes.buffer.slice(0))).duration * 1000;
                }
                const heard = await followStreamSpeech(liveTalkingSessionRef.current?.pc, duration, () => narrationNonceRef.current !== nonce);
                if (narrationNonceRef.current !== nonce) return;
                if (heard) {
                  setIsAudioPlaying(false);
                  setAvatarState('listening');
                  return;
                }
              } catch (error) {
                console.warn('Interviewer stream audio unavailable', error);
              }
            }
            if (narrationNonceRef.current !== nonce) return;
            setAvatarMode('voice-only');
            setIsAudioPlaying(false);
            const blobUrl = URL.createObjectURL(new Blob([bytes], { type: res.mimeType || 'audio/wav' }));
            await Promise.race([
              prepareLipTimeline(blobUrl, clean),
              new Promise((r) => setTimeout(r, 250)),
            ]);
            if (narrationNonceRef.current !== nonce) {
              revokeBlobUrlSafe(blobUrl);
              return;
            }
            const audio = new Audio(blobUrl);
            audio.muted = isSpeakerMuted;
            audioElRef.current = audio;
            activeAudioBlobUrlRef.current = blobUrl;
            audio.onplaying = () => {
              if (narrationNonceRef.current === nonce) {
                startSpeechMeterForAudio(audio, clean);
                setIsAudioPlaying(true);
              }
            };
            audio.onended = () => {
              cleanupActiveAudio();
              if (liveTalkingSessionRef.current?.sessionid) {
                setTimeout(() => {
                  if (narrationNonceRef.current === nonce && liveTalkingSessionRef.current?.sessionid) {
                    interviewService.interruptLiveTalking({ sessionid: liveTalkingSessionRef.current.sessionid });
                  }
                }, 200);
              }
              if (narrationNonceRef.current === nonce) {
                stopSpeechMeter();
                setIsAudioPlaying(false);
                setAvatarState('listening');
              }
            };
            audio.onerror = () => {
              cleanupActiveAudio();
              if (narrationNonceRef.current === nonce) {
                stopSpeechMeter();
                setIsAudioPlaying(false);
                setAvatarState('listening');
              }
            };
            audio.play().catch((playErr) => {
              if (playErr?.name === 'NotAllowedError') {
                pendingAudioRef.current = { audio, url: blobUrl, nonce };
                setNeedsAudioResume(true);
              } else if (narrationNonceRef.current === nonce) {
                audio.onerror?.();
              }
            });
            return;
          } catch (err) {
            lastErr = err;
            console.warn('[Wav2LipPipeline] speakLiveTalking attempt failed:', attempt + 1, err?.response?.data?.error?.message || err?.message || err);
          }
        }
        if (narrationNonceRef.current !== nonce) return;
        console.warn('[Wav2LipPipeline] Falling back to local speech animation:', lastErr?.message || lastErr);
      }

      // 1. Voice-only fallback if Wav2Lip256 WebRTC is unavailable
      setAvatarMode('voice-only');
      let resolvedAudioUrl = null;
      try {
        const prefetched = interviewService.consumePrefetchedSpeechAudio(
          text,
          activePersona.ttsVoice || activePersona.voice,
          activePersona.geminiVoice
        );
        resolvedAudioUrl = prefetched
          ? await prefetched
          : await interviewService.getSpeechAudio(
            text,
            activePersona.ttsVoice || activePersona.voice,
            activePersona.geminiVoice
          );
      } catch (_) { }

      if (narrationNonceRef.current !== nonce) {
        if (resolvedAudioUrl) revokeBlobUrlSafe(resolvedAudioUrl);
        return;
      }

      if (resolvedAudioUrl) {
        console.info('[VoiceMatchProof]', {
          personaId: activePersona.id,
          name: activePersona.name,
          geminiVoice: activePersona.geminiVoice,
          voice: activePersona.ttsVoice || activePersona.voice,
          source: 'server-gemini-tts',
        });
        await Promise.race([
          prepareLipTimeline(resolvedAudioUrl, text),
          new Promise((r) => setTimeout(r, 250)),
        ]);
        if (narrationNonceRef.current !== nonce) {
          revokeBlobUrlSafe(resolvedAudioUrl);
          return;
        }

        const audio = new Audio(resolvedAudioUrl);
        audio.volume = 1.0;
        audio.muted = isSpeakerMuted;
        audioElRef.current = audio;
        pendingAudioRef.current = null;
        setNeedsAudioResume(false);
        audio.onplaying = () => {
          if (narrationNonceRef.current === nonce) {
            setIsAudioPlaying(true);
            startSpeechMeterForAudio(audio, text);
          }
        };
        audio.onended = () => {
          revokeBlobUrlSafe(resolvedAudioUrl);
          if (pendingAudioRef.current?.audio === audio) pendingAudioRef.current = null;
          if (narrationNonceRef.current === nonce) {
            stopSpeechMeter();
            setIsAudioPlaying(false);
            setAvatarState('listening');
          }
        };
        audio.onerror = () => {
          revokeBlobUrlSafe(resolvedAudioUrl);
          if (pendingAudioRef.current?.audio === audio) pendingAudioRef.current = null;
          if (narrationNonceRef.current === nonce) {
            stopSpeechMeter();
            setIsAudioPlaying(false);
            setAvatarState('listening');
          }
        };
        try {
          await audio.play();
        } catch (_playErr) {
          if (_playErr?.name === 'AbortError' || narrationNonceRef.current !== nonce) {
            revokeBlobUrlSafe(resolvedAudioUrl);
            return;
          }
          pendingAudioRef.current = { audio, url: resolvedAudioUrl, nonce };
          if (narrationNonceRef.current === nonce) {
            setIsAudioPlaying(false);
            setNeedsAudioResume(true);
          }
        }
        return;
      }
    } catch (_) { }

    if (narrationNonceRef.current !== nonce) return;

    // Guaranteed spoken fallback via Web Speech API if server audio endpoints are offline
    if (typeof window !== 'undefined' && window.speechSynthesis && text.trim()) {
      try {
        const cleanText = text.trim();
        const utter = new SpeechSynthesisUtterance(cleanText);
        const textTimeline = buildTextTimedTimeline(cleanText, 0.96);
        const langLower = String(config.language || 'English').trim().toLowerCase();
        utter.lang = langLower === 'hindi' ? 'hi-IN' : langLower === 'marathi' ? 'mr-IN' : 'en-IN';
        const matchedVoice = pickBrowserVoiceForPersona(activePersona, utter.lang);
        if (matchedVoice) utter.voice = matchedVoice;
        utter.pitch = String(activePersona?.gender || '').toLowerCase() === 'female' ? 1.04 : 0.94;
        utter.rate = 0.96;
        utter.volume = 1.0;
        let started = false;
        let realOnStartFired = false;
        const finishTts = () => {
          if (narrationNonceRef.current === nonce) {
            stopSpeechMeter();
            setIsAudioPlaying(false);
            setAvatarState('listening');
          }
        };
        const activateTts = (isRealStart = false) => {
          if (narrationNonceRef.current !== nonce) return;
          if (isRealStart) {
            realOnStartFired = true;
            // Re-anchor lip-sync clock to the exact millisecond real speech audio begins
            lipSyncRef.current = {
              audioEl: null,
              timeline: null,
              textTimeline,
              ttsStartedAtMs: performance.now(),
              boundaryOffsetSec: 0,
              rateScale: 1,
            };
            if (!started) {
              started = true;
              setIsAudioPlaying(true);
            }
            return;
          }
          if (started) return;
          started = true;
          lipSyncRef.current = {
            audioEl: null,
            timeline: null,
            textTimeline,
            ttsStartedAtMs: performance.now(),
            boundaryOffsetSec: 0,
            rateScale: 1,
          };
          setIsAudioPlaying(true);
        };
        utter.onstart = () => activateTts(true);
        utter.onboundary = (evt) => {
          if (narrationNonceRef.current !== nonce) return;
          if (!started) activateTts(true);
          if (!lipSyncRef.current?.ttsStartedAtMs) return;
          const cueTime = findCharCueTime(textTimeline, evt?.charIndex || 0);
          if (typeof cueTime === 'number') {
            const elapsedSec = Math.max(0.05, (performance.now() - lipSyncRef.current.ttsStartedAtMs) / 1000);
            if (cueTime > 0.35 && elapsedSec > 0.35) {
              const observedRate = Math.max(0.7, Math.min(1.4, cueTime / elapsedSec));
              lipSyncRef.current.rateScale = observedRate;
              lipSyncRef.current.boundaryOffsetSec = cueTime - elapsedSec * observedRate;
            } else {
              lipSyncRef.current.boundaryOffsetSec = cueTime - elapsedSec;
            }
          }
        };
        utter.onend = finishTts;
        utter.onerror = finishTts;
        setAvatarMode('voice-only');
        const synth = window.speechSynthesis;
        const triggerSpeak = () => {
          if (narrationNonceRef.current !== nonce) return;
          try {
            synth.speak(utter);
          } catch (_) { }
        };
        if (synth.speaking || synth.pending) {
          synth.cancel();
          setTimeout(triggerSpeak, 50);
        } else {
          triggerSpeak();
        }
        // Fallback activation only if browser fails to fire onstart within 700ms
        setTimeout(() => {
          if (narrationNonceRef.current === nonce && !started && !realOnStartFired) {
            activateTts(false);
          }
        }, 700);
        // Watchdog guarantees Chromium SpeechSynthesis hang never leaves avatarState stuck in greeting/speaking blocking mic
        if (speechWatchdogRef.current) clearTimeout(speechWatchdogRef.current);
        const maxWaitMs = Math.min(45000, Math.max(4000, Math.round((textTimeline.duration + 3.5) * 1000)));
        speechWatchdogRef.current = setTimeout(() => {
          if (narrationNonceRef.current === nonce) {
            try { window.speechSynthesis?.cancel(); } catch (_) { }
            finishTts();
          }
        }, maxWaitMs);
        return;
      } catch (_) { }
    }

    setAvatarMode('voice-only');
    stopSpeechMeter();
    setIsAudioPlaying(false);
    setAvatarState('listening');
  }, [isSpeakerMuted, currentQuestionIndex, activePersona, config.language, startSpeechMeterForAudio, stopSpeechMeter, cleanupActiveAudio]);

  // Speak personalized intro (interviewer name + chosen topic + chosen skills) + Q1, then Q2..QN with natural transitions
  useEffect(() => {
    if (!hasQuestions || !currentQuestion?.question) return undefined;
    const key = `${currentQuestionIndex}:${currentQuestion.question}`;
    if (lastSpokenQuestionRef.current === key) return undefined;

    const lang = config.language || config.conversationLanguage || 'English';
    const isInitialGreeting = currentQuestionIndex === 0 && !activeSession?.introDelivered && !introDeliveredRef.current;
    let textToSpeak = '';
    if (isInitialGreeting) {
      const topicLabel =
        config.roleTitle ||
        activeSession?.role ||
        (config.track === 'core'
          ? 'Core Subject'
          : config.track === 'skill'
            ? 'Skill-Based'
            : config.track === 'resume'
              ? 'Resume-Based'
              : config.interviewType === 'HR'
                ? 'HR & Behavioral'
                : 'Technical');
      const skillsList =
        Array.isArray(config.selectedTechnologies) && config.selectedTechnologies.length > 0
          ? config.selectedTechnologies
          : Array.isArray(config.selectedCoreSubjects) && config.selectedCoreSubjects.length > 0
            ? config.selectedCoreSubjects
            : Array.isArray(config.hrRounds) && config.hrRounds.length > 0
              ? config.hrRounds
              : [];
      const intro = buildStandardizedIntro(activePersona.name, lang, {
        roleTitle: topicLabel,
        track: config.track,
        skills: skillsList,
        technology: config.technology || activeSession?.technology,
      });
      textToSpeak = `${intro} ${currentQuestion.question}`;
    } else {
      textToSpeak = nextFeedbackRef.current
        ? `${nextFeedbackRef.current} ${currentQuestion.question}`
        : buildQuestionTransition(currentQuestionIndex, questions.length, currentQuestion.question, lang);
    }

    let cancelled = false;
    const speakTimer = setTimeout(() => {
      if (cancelled || lastSpokenQuestionRef.current === key) return;
      lastSpokenQuestionRef.current = key;
      nextFeedbackRef.current = '';
      if (isInitialGreeting) {
        introDeliveredRef.current = true;
        markIntroDelivered?.();
        narrateText(textToSpeak, 'greeting');
      } else {
        narrateText(textToSpeak || currentQuestion.question, 'speaking');
      }
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(speakTimer);
    };
  }, [
    hasQuestions,
    currentQuestionIndex,
    currentQuestion?.question,
    questions.length,
    narrateText,
    activePersona.name,
    isSpeakerMuted,
    config.language,
    config.conversationLanguage,
    config.technology,
    config.roleTitle,
    config.track,
    config.interviewType,
    config.selectedTechnologies,
    config.selectedCoreSubjects,
    config.hrRounds,
    activeSession?.introDelivered,
    activeSession?.role,
    activeSession?.technology,
    markIntroDelivered,
  ]);

  // Pre-render the next question cleanly with real MuseTalk v1.5 neural lip-sync once candidate is listening
  useEffect(() => {
    if (avatarState !== 'listening' || !hasQuestions || isSpeakerMuted) return undefined;
    const nextQText = questions[currentQuestionIndex + 1]?.question;
    if (!nextQText) return undefined;
    const spokenNext = buildQuestionTransition(
      currentQuestionIndex + 1,
      questions.length,
      nextQText,
      config.language || 'English'
    );
    const delayTimer = setTimeout(() => {
      // LiveTalking synthesizes the exact spoken turn, including any feedback.
      if (liveTalkingSessionRef.current?.sessionid) return;
      prefetchQuestionTurn(spokenNext || nextQText);
    }, 600);
    return () => clearTimeout(delayTimer);
  }, [avatarState, hasQuestions, isSpeakerMuted, questions, currentQuestionIndex, config.language, prefetchQuestionTurn, activePersona.ttsVoice, activePersona.voice, activePersona.geminiVoice]);

  // Live SpeechRecognition (pauses while interviewer is speaking; auto-flushes interim text so voice is never lost)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const flushInterimToAnswer = () => {
      const pending = latestInterimRef.current?.trim();
      latestInterimRef.current = '';
      setInterimTranscript('');
      if (pending && !handleVoiceCueRef.current?.(pending)) {
        setCandidateAnswer((prev) => {
          const base = prev.trimEnd();
          if (base.endsWith(pending)) return prev;
          return base ? `${base} ${pending}` : pending;
        });
      }
    };

    if (
      !SR ||
      sttFallbackActive ||
      !isDictationActive ||
      isMicMuted ||
      avatarState === 'speaking' ||
      avatarState === 'greeting' ||
      avatarState === 'closing' ||
      !hasQuestions
    ) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (_) { }
        recognitionRef.current = null;
      }
      flushInterimToAnswer();
      return undefined;
    }

    let restartTimer = null;
    let disposed = false;
    let errorStreak = 0;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = config.language === 'Hindi' ? 'hi-IN' : config.language === 'Marathi' ? 'mr-IN' : 'en-IN';

    recognition.onresult = (event) => {
      if (isSpeakingRef.current) return; // Never transcribe AI's own voice
      errorStreak = 0;
      setSttFallbackActive(false);
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || '';
        if (res.isFinal) {
          finalChunk += `${transcript.trim()} `;
        } else {
          interim += transcript;
        }
      }

      const trimmedInterim = interim.trim();
      latestInterimRef.current = trimmedInterim;
      setInterimTranscript(trimmedInterim);

      if (finalChunk.trim()) {
        latestInterimRef.current = '';
        setInterimTranscript('');
        const addition = finalChunk.trim();
        if (handleVoiceCueRef.current?.(addition)) return;
        setCandidateAnswer((prev) => {
          const base = prev.trimEnd();
          if (base.endsWith(addition)) return prev; // Prevent duplicate transcription
          return base ? `${base} ${addition}` : addition;
        });
      }
    };

    recognition.onerror = (evt) => {
      const code = evt?.error || '';
      errorStreak += 1;
      if (
        code === 'service-not-allowed' ||
        code === 'audio-capture' ||
        code === 'not-allowed' ||
        (code === 'network' && errorStreak >= 2)
      ) {
        setSttFallbackActive(true);
      }
    };
    recognition.onend = () => {
      if (disposed) return;
      flushInterimToAnswer();
      if (isDictationActive && !isMicMuted && !isSpeakingRef.current && !sttFallbackActive) {
        restartTimer = setTimeout(() => {
          if (disposed) return;
          try { recognition.start(); } catch (_) { }
        }, 280);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (_) {
      restartTimer = setTimeout(() => {
        if (disposed) return;
        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch (_e) {
          setSttFallbackActive(true);
        }
      }, 280);
    }

    return () => {
      disposed = true;
      if (restartTimer) clearTimeout(restartTimer);
      try { recognition.stop(); } catch (_) { }
      recognitionRef.current = null;
    };
  }, [isDictationActive, isMicMuted, avatarState, config.language, hasQuestions, sttFallbackActive]);

  // Chunked Whisper transcription fallback when browser SpeechRecognition is unavailable or offline
  useEffect(() => {
    const hasNativeSR = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    const shouldUseWhisper =
      hasQuestions &&
      isDictationActive &&
      !isMicMuted &&
      localStream &&
      localStream.getAudioTracks().some((t) => t.readyState === 'live') &&
      avatarState !== 'speaking' &&
      avatarState !== 'greeting' &&
      avatarState !== 'closing' &&
      (!hasNativeSR || sttFallbackActive);

    if (!shouldUseWhisper || typeof MediaRecorder === 'undefined') return undefined;

    let stopped = false;
    const audioOnlyStream = new MediaStream(localStream.getAudioTracks());
    const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
    const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
    let recorder = null;
    let loopTimer = null;

    const recordSegment = () => {
      if (stopped || isSpeakingRef.current) return;
      try {
        const chunks = [];
        recorder = mimeType
          ? new MediaRecorder(audioOnlyStream, { mimeType })
          : new MediaRecorder(audioOnlyStream);
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = async () => {
          if (stopped || chunks.length === 0) return;
          const blob = new Blob(chunks, { type: mimeType || recorder.mimeType || 'audio/webm' });
          if (blob.size < 1600) return;
          try {
            const buf = new Uint8Array(await blob.arrayBuffer());
            let bin = '';
            for (let i = 0; i < buf.length; i += 1) bin += String.fromCharCode(buf[i]);
            const audioBase64 = btoa(bin);
            const langNorm = String(config.language || 'English').trim().toLowerCase();
            const isoLang = langNorm === 'hindi' ? 'hi' : langNorm === 'marathi' ? 'mr' : 'en';
            const res = await api.post(
              '/ai-assistant/voice/transcribe',
              { audioBase64, mimeType: (mimeType || 'audio/webm').split(';')[0], language: isoLang },
              { timeout: 12000 }
            );
            const txt = res?.data?.text?.trim();
            if (txt && !stopped && !isSpeakingRef.current) {
              if (handleVoiceCueRef.current?.(txt)) return;
              setCandidateAnswer((prev) => {
                const base = prev.trimEnd();
                if (base.endsWith(txt)) return prev;
                return base ? `${base} ${txt}` : txt;
              });
            }
          } catch (_) { }
        };
        recorder.start();
        loopTimer = setTimeout(() => {
          try { if (recorder?.state === 'recording') recorder.stop(); } catch (_) { }
          if (!stopped) recordSegment();
        }, 4200);
      } catch (_) { }
    };

    recordSegment();
    return () => {
      stopped = true;
      if (loopTimer) clearTimeout(loopTimer);
      try { if (recorder?.state === 'recording') recorder.stop(); } catch (_) { }
    };
  }, [hasQuestions, isDictationActive, isMicMuted, localStream, avatarState, sttFallbackActive, config.language]);

  // Atomic finalization handler (delivers localized closing statement on natural completion)
  const handleFinalizeSession = useCallback(async (withClosing = false) => {
    if (isFinalizingRef.current) return;
    isFinalizingRef.current = true;
    const withClosingAudio = withClosing === true;
    if (withClosingAudio && !isSpeakerMuted) {
      const lang = String(config.language || 'English').trim().toLowerCase();
      const closingLine =
        lang === 'hindi'
          ? `समय देने के लिए धन्यवाद। मैं ${activePersona.name} हूँ, आपका मूल्यांकन रिपोर्ट अब तैयार हो रहा है।`
          : lang === 'marathi'
            ? `वेळ दिल्याबद्दल धन्यवाद. मी ${activePersona.name}, तुमचा मूल्यमापन अहवाल आता तयार केला जात आहे.`
            : `Thank you for your time today. I am ${activePersona.name}, and your evaluation scorecard is being prepared now.`;
      narrateText([nextFeedbackRef.current, closingLine].filter(Boolean).join(' '), 'closing');
      nextFeedbackRef.current = '';
    } else {
      stopAllMedia();
    }
    try {
      await finishInterview(elapsedSeconds);
    } catch {
      isFinalizingRef.current = false;
    } finally {
      stopAllMedia();
    }
  }, [finishInterview, elapsedSeconds, stopAllMedia, isSpeakerMuted, config.language, activePersona.name, narrateText]);

  // Track candidate answer activity & reset 5-second auto-hint loop cleanly per question
  useEffect(() => {
    if (hintLoopQIdxRef.current !== currentQuestionIndex) {
      hintLoopQIdxRef.current = currentQuestionIndex;
      hintLoopCountForQRef.current = 0;
    }
    lastCandidateActivityAtRef.current = Date.now();
  }, [currentQuestionIndex, candidateAnswer, interimTranscript, avatarState]);

  // Strict real-time proctoring: verbal interviewer restriction + warning banner when looking outside camera, leaving frame, or multiple faces
  useEffect(() => {
    const v = monitoring.strictViolation;
    if (!v || !v.id || lastStrictWarnIdRef.current === v.id) return;
    lastStrictWarnIdRef.current = v.id;
    const langNorm = String(config.language || 'English').trim().toLowerCase();
    const localizedMessage =
      langNorm === 'hindi'
        ? v.type === 'multiple-faces'
          ? 'सख्त नियम: कैमरे के सामने एक से अधिक व्यक्ति दिखाई दे रहे हैं। कृपया अकेले ही साक्षात्कार दें।'
          : v.type === 'no-face'
            ? 'सख्त नियम: कृपया तुरंत कैमरे के ठीक सामने बैठें। कैमरे से बाहर जाना वर्जित है।'
            : 'सख्त नियम: कृपया स्क्रीन और कैमरे पर सीधी नज़र रखें। बाहर देखना सख्त मना है।'
        : langNorm === 'marathi'
          ? v.type === 'multiple-faces'
            ? 'कठोर सूचना: कॅमेऱ्यात एकापेक्षा जास्त व्यक्ती दिसत आहेत. कृपया एकट्यानेच मुलाखत द्या.'
            : v.type === 'no-face'
              ? 'कठोर सूचना: कृपया लगेच कॅमेऱ्यासमोर बसा. कॅमेऱ्याबाहेर जाणे सक्त मनाई आहे.'
              : 'कठोर सूचना: कृपया कॅमेरा आणि स्क्रीनकडेच लक्ष द्या. बाहेर पाहणे सक्त मनाई आहे.'
          : v.message;
    setProctoringAlert({ ...v, message: localizedMessage });

    const now = Date.now();
    if (
      !isSpeakerMuted &&
      !isSubmittingTurn &&
      !isEvaluating &&
      avatarState === 'listening' &&
      now - lastStrictSpeechAtRef.current > 11000
    ) {
      lastStrictSpeechAtRef.current = now;
      setAvatarExpression('Serious');
      narrateText(localizedMessage, 'speaking');
    }
  }, [monitoring.strictViolation, config.language, isSpeakerMuted, isSubmittingTurn, isEvaluating, avatarState, narrateText]);

  // Strict proctoring: detect tab switching / leaving interview window
  useEffect(() => {
    if (!hasQuestions) return undefined;
    const handleVisibility = () => {
      if (document.hidden) {
        const now = Date.now();
        const langNorm = String(config.language || 'English').trim().toLowerCase();
        const tabMsg =
          langNorm === 'hindi'
            ? 'सख्त ध्यान प्रतिबंध: लाइव साक्षात्कार के दौरान टैब या विंडो न बदलें।'
            : langNorm === 'marathi'
              ? 'कठोर सूचना: थेट मुलाखतीदरम्यान टॅब किंवा विंडो बदलू नका.'
              : 'Strict Focus Restriction: Do not switch tabs or windows during the live interview.';
        const alertObj = {
          id: `tab_${now}`,
          type: 'tab-switch',
          message: tabMsg,
          count: (monitoring.violationCount || 0) + 1,
        };
        setProctoringAlert(alertObj);
        if (
          !isSpeakerMuted &&
          !isEvaluating &&
          !isAudioPlaying &&
          avatarState === 'listening' &&
          now - lastStrictSpeechAtRef.current > 15000
        ) {
          lastStrictSpeechAtRef.current = now;
          setAvatarExpression('Serious');
          narrateText(tabMsg, 'speaking');
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [hasQuestions, config.language, monitoring.violationCount, isSpeakerMuted, isEvaluating, narrateText]);

  // 5-second auto-hint & encouragement coaching loop when candidate is stuck or forgets the answer
  useEffect(() => {
    if (
      !hasQuestions ||
      !currentQuestion?.question ||
      avatarState !== 'listening' ||
      isSubmittingTurn ||
      isEvaluating
    ) {
      return undefined;
    }

    const loopTimer = setInterval(async () => {
      if (
        isSpeakingRef.current ||
        autoHintInFlightRef.current ||
        hintLoopCountForQRef.current >= 3 ||
        proctoringAlert
      ) {
        return;
      }
      const typedLen = candidateAnswer.trim().length + interimTranscript.trim().length;
      if (typedLen >= 25) return;

      const idleMs = Date.now() - lastCandidateActivityAtRef.current;
      if (idleMs < 5000) return;

      const nextLoopNum = hintLoopCountForQRef.current + 1;
      hintLoopCountForQRef.current = nextLoopNum;
      lastCandidateActivityAtRef.current = Date.now();
      autoHintInFlightRef.current = true;

      try {
        if (nextLoopNum === 1 || nextLoopNum === 2) {
          const hintRes = await interviewService.processTurn({
            interviewId,
            userId: ownerScope,
            questionIndex: currentQuestionIndex,
            question: currentQuestion.question,
            candidateAnswer:
              candidateAnswer.trim() ||
              `[Candidate is silent / unable to recall yet — coaching loop ${nextLoopNum} at 5s. Give brief warm encouragement and 1 practical hint without giving away the complete final answer.]`,
            conversationHistory: (candidateTranscripts || []).slice(-4).map((t) => ({
              role: 'user',
              content: `${t.question}: ${t.candidateAnswer}`,
            })),
            role: config.role,
            language: config.language,
            personaId: activePersona.id,
            remainingSeconds: sessionTimeLeft,
            trainingMode: true,
            intent: 'hint',
            config,
          });

          if (hintRes?.coachingFeedback) {
            setCoachingFeedback(hintRes.coachingFeedback);
          }
          setAvatarExpression('Encouraging');
          const spoken =
            hintRes?.interviewerSpokenText ||
            'Take your time — if it does not come to mind immediately, start with the core problem this concept solves and we can build from there.';
          if (!isSpeakerMuted) {
            narrateText(spoken, 'speaking');
          }
        } else {
          const lang = String(config.language || 'English').trim().toLowerCase();
          const finalEncouragement =
            lang === 'hindi'
              ? 'कोई बात नहीं — अपने शब्दों में जो भी मुख्य विचार याद हो वह बताएं, या आप अगले प्रश्न पर भी जा सकते हैं।'
              : lang === 'marathi'
                ? 'हरकत नाही — तुमच्या शब्दांत आठवणारी मुख्य कल्पना सांगा, किंवा तुम्ही पुढच्या प्रश्नावर जाऊ शकता.'
                : 'No worries at all — share whatever intuition you recall in your own words, or feel free to move to the next question whenever you are ready.';
          setAvatarExpression('Encouraging');
          if (!isSpeakerMuted) {
            narrateText(finalEncouragement, 'speaking');
          }
        }
      } catch (_) {
      } finally {
        lastCandidateActivityAtRef.current = Date.now();
        autoHintInFlightRef.current = false;
      }
    }, 1000);

    return () => clearInterval(loopTimer);
  }, [
    hasQuestions,
    currentQuestion,
    currentQuestionIndex,
    avatarState,
    isSubmittingTurn,
    isEvaluating,
    candidateAnswer,
    interimTranscript,
    proctoringAlert,
    interviewId,
    ownerScope,
    candidateTranscripts,
    config,
    activePersona.id,
    sessionTimeLeft,
    isSpeakerMuted,
    narrateText,
  ]);

  // Session & per-question countdown timers
  useEffect(() => {
    if (!hasQuestions || isInterviewPaused) return undefined;
    const interval = setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSessionTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinalizeSession(true);
          return 0;
        }
        return prev - 1;
      });
      setQuestionTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [hasQuestions, isInterviewPaused, handleFinalizeSession]);

  useSkillioCapabilities('mock_interview_room', {
    pause_interview_room: () => {
      setIsInterviewPaused(true);
      if (audioElRef.current) {
        try {
          audioElRef.current.pause();
        } catch (_) { }
      }
      return true;
    },
    resume_interview_room: () => {
      setIsInterviewPaused(false);
      if (audioElRef.current && audioElRef.current.paused && audioElRef.current.src) {
        audioElRef.current.play().catch(() => { });
      }
      return true;
    },
    end_interview_room: async () => {
      await handleFinalizeSession(false);
      return true;
    },
    next_question: async () => {
      await handleSubmitAndAdvance(false);
      return true;
    },
    toggle_code_editor: () => {
      if (!isCodingAllowed) return false;
      setCodingWorkspaceOpen(!isCodingWorkspaceOpen);
      return true;
    },
  });

  // Save current turn & advance cleanly (supports Gemini training coaching, encouragement, instructions & follow-ups)
  const handleSubmitAndAdvance = async (requestFollowUp = false) => {
    if (!currentQuestion || isSubmittingTurn || isAdvancingRef.current) return;
    const finalText = [candidateAnswer.trim(), interimTranscript.trim()].filter(Boolean).join(' ');
    const prompt = followUpPrompt || currentQuestion.question;
    const intent = requestFollowUp ? interviewIntent(finalText) : 'answer';
    if (intent === 'skip' || (intent === 'unsure' && (offeredRetryRef.current || sessionTimeLeft <= 30))) {
      return handleSkipQuestion();
    }
    if (requestFollowUp && (!finalText || intent === 'repeat' || intent === 'unsure')) {
      if (intent === 'unsure') offeredRetryRef.current = true;
      setCandidateAnswer('');
      setInterimTranscript('');
      setAvatarExpression('Encouraging');
      narrateText(intent === 'unsure' ? recoveryPrompt(prompt, config.language) : prompt, 'speaking');
      return;
    }
    isAdvancingRef.current = true;
    setIsSubmittingTurn(true);
    setAvatarState('thinking');
    setAvatarExpression('Serious');

    const isStuckForHint =
      trainingMode &&
      finalText.length > 0 &&
      finalText.length < 110 &&
      /\b(?:hint|help me|clue)\b/i.test(
        finalText.toLowerCase()
      );
    const isConversationalRequest =
      finalText.length > 0 &&
      finalText.length < 110 &&
      /\b(?:clarify|rephrase|repeat|say that again|simpler|explain the question|what do you mean|wait|hold on|let me think)\b/i.test(
        finalText.toLowerCase()
      );

    // Call Gemini coach/evaluator whenever Send Answer is clicked or follow-up/conversational/stuck turn requested
    const followUpsOn = config.adaptiveFollowUps !== false;
    const allowProbe = (trainingMode || followUpsOn) && !followUpPrompt && sessionTimeLeft > 60;
    const shouldCallTurnApi = requestFollowUp && Boolean(finalText);

    if (shouldCallTurnApi) {
      try {
        const turnRes = await interviewService.processTurn({
          interviewId,
          userId: ownerScope,
          questionIndex: currentQuestionIndex,
          question: prompt,
          candidateAnswer: finalText,
          conversationHistory: (candidateTranscripts || []).slice(-4).map((t) => ({
            role: 'user',
            content: `${t.question}: ${t.candidateAnswer}`,
          })),
          role: config.role,
          language: config.language,
          personaId: activePersona.id,
          remainingSeconds: sessionTimeLeft,
          trainingMode,
          intent: isStuckForHint ? 'hint' : 'answer',
          config,
        });

        if (turnRes?.coachingFeedback) {
          setCoachingFeedback(turnRes.coachingFeedback);
        }

        const probe = turnRes?.followUp?.trim();
        const spoken = turnRes?.interviewerSpokenText?.trim() || probe;
        const shouldStayForCoaching =
          Boolean(spoken) && (allowProbe || isStuckForHint || isConversationalRequest) &&
          !turnRes.shouldAdvanceToNextQuestion;

        if (turnRes?.shouldAdvanceToNextQuestion) {
          nextFeedbackRef.current = turnRes.interviewerSpokenText?.trim() || '';
        }

        if (shouldStayForCoaching) {
          if (!isConversationalRequest && !isStuckForHint) {
            recordAnswerTurn({
              questionId: currentQuestion.questionId || currentQuestion.id || `q_${currentQuestionIndex}`,
              question: followUpPrompt || currentQuestion.question,
              candidateAnswer: finalText,
              timestamp: new Date().toISOString(),
            });
            if (turnRes.followUp) {
              setFollowUpPrompt(turnRes.followUp);
            }
          }
          setCandidateAnswer('');
          setInterimTranscript('');
          setAvatarExpression('Encouraging');
          setIsSubmittingTurn(false);
          isAdvancingRef.current = false;
          // Ask one question, keeping the visible prompt and the voice in sync.
          const reply = probe && !spoken.includes(probe)
            ? spoken.includes('?') ? probe : `${spoken} ${probe}`
            : spoken;
          narrateText(reply);
          return;
        }
      } catch (_) { }
    }

    if (finalText && !nextFeedbackRef.current && currentQuestionIndex + 1 < questions.length) {
      const responses = {
        hindi: ['धन्यवाद। अब अगला सवाल लेते हैं।', 'ठीक है, अब एक और सवाल।'],
        marathi: ['धन्यवाद. आता पुढचा प्रश्न घेऊया.', 'ठीक आहे, आता आणखी एक प्रश्न.'],
        english: ['Thanks for walking me through that.', 'Got it. Let’s move on.'],
      };
      const lines = responses[config.language?.toLowerCase()] || responses.english;
      nextFeedbackRef.current = lines[currentQuestionIndex % lines.length];
    }
    recordAnswerTurn({
      questionId: currentQuestion.questionId || currentQuestion.id || `q_${currentQuestionIndex}`,
      question: followUpPrompt || currentQuestion.question,
      candidateAnswer: finalText,
      timestamp: new Date().toISOString(),
    });

    try {
      localStorage.removeItem(draftStorageKey);
    } catch (_) { }

    setCandidateAnswer('');
    setInterimTranscript('');
    setFollowUpPrompt('');
    setCoachingFeedback(null);
    setIsSubmittingTurn(false);

    if (currentQuestionIndex + 1 >= questions.length) {
      await handleFinalizeSession(true);
    } else {
      advanceQuestion();
    }
  };

  // Real-time Gemini Interviewer Hint / Instruction (spoken + coaching card without ending question)
  const handleRequestCoachHint = async () => {
    if (!currentQuestion || isSubmittingTurn || isAdvancingRef.current) return;
    setIsSubmittingTurn(true);
    setAvatarState('thinking');
    setAvatarExpression('Friendly');

    const partialText = [candidateAnswer.trim(), interimTranscript.trim()].filter(Boolean).join(' ');
    try {
      const hintRes = await interviewService.processTurn({
        interviewId,
        userId: ownerScope,
        questionIndex: currentQuestionIndex,
        question: currentQuestion.question,
        candidateAnswer: partialText,
        conversationHistory: (candidateTranscripts || []).slice(-4).map((t) => ({
          role: 'user',
          content: `${t.question}: ${t.candidateAnswer}`,
        })),
        role: config.role,
        language: config.language,
        personaId: activePersona.id,
        remainingSeconds: sessionTimeLeft,
        trainingMode: true,
        intent: 'hint',
        config,
      });

      if (hintRes?.coachingFeedback) {
        setCoachingFeedback(hintRes.coachingFeedback);
      }
      setAvatarExpression('Encouraging');
      setIsSubmittingTurn(false);
      if (hintRes?.interviewerSpokenText) {
        narrateText(hintRes.interviewerSpokenText);
      } else {
        setAvatarState('listening');
      }
    } catch (_) {
      setIsSubmittingTurn(false);
      setAvatarState('listening');
    }
  };

  handleRequestCoachHintRef.current = handleRequestCoachHint;
  handleSubmitAndAdvanceRef.current = handleSubmitAndAdvance;
  handleVoiceCueRef.current = (spokenChunk) => {
    const clean = String(spokenChunk || '').trim().toLowerCase();
    if (!clean || clean.length > 90 || isSubmittingTurn || isAdvancingRef.current) return false;
    if (/^(?:give me a hint|hint please|i don'?t remember|don'?t remember|help me|i forgot)\b/i.test(clean)) {
      handleRequestCoachHintRef.current?.();
      return true;
    }
    if (/^(?:repeat the question|repeat question|say that again|pardon)\b/i.test(clean)) {
      narrateText(followUpPrompt || currentQuestion?.question || '', 'speaking');
      return true;
    }
    if (/^(?:submit my answer|submit answer|finish answer|that'?s my answer)\b/i.test(clean)) {
      handleSubmitAndAdvanceRef.current?.(true);
      return true;
    }
    return false;
  };

  const handleSkipQuestion = async () => {
    if (!currentQuestion || isSubmittingTurn || isAdvancingRef.current) return;
    stopInterviewerSpeech();
    isAdvancingRef.current = true;
    setIsSubmittingTurn(true);

    recordAnswerTurn({
      questionId: currentQuestion.questionId || currentQuestion.id || `q_${currentQuestionIndex}`,
      question: followUpPrompt || currentQuestion.question,
      candidateAnswer: '',
      status: 'Skipped',
      timestamp: new Date().toISOString(),
    });

    try {
      localStorage.removeItem(draftStorageKey);
    } catch (_) { }

    setCandidateAnswer('');
    setInterimTranscript('');
    setFollowUpPrompt('');
    setIsSubmittingTurn(false);

    if (currentQuestionIndex + 1 >= questions.length) {
      await handleFinalizeSession();
    } else {
      advanceQuestion();
    }
  };

  const handleToggleFullscreen = () => {
    if (!roomContainerRef.current) return;
    if (typeof document !== 'undefined' && !document.fullscreenElement && !isFullscreen) {
      if (roomContainerRef.current.requestFullscreen) {
        roomContainerRef.current
          .requestFullscreen()
          .then(() => setIsFullscreen(true))
          .catch(() => setIsFullscreen(true));
      } else {
        setIsFullscreen(true);
      }
    } else if (typeof document !== 'undefined' && document.fullscreenElement) {
      document
        .exitFullscreen?.()
        .then(() => setIsFullscreen(false))
        .catch(() => setIsFullscreen(false));
    } else {
      setIsFullscreen(false);
    }
  };

  const wordCount = useMemo(() => {
    const t = candidateAnswer.trim();
    return t ? t.split(/\s+/).length : 0;
  }, [candidateAnswer]);

  const handleResumeAudio = useCallback(async () => {
    const pending = pendingAudioRef.current;
    setNeedsAudioResume(false);
    if (avatarMode === 'musetalk' && avatarVideoUrl) {
      setAvatarState((prev) => (prev === 'greeting' ? 'greeting' : 'speaking'));
      setResumePlayNonce((n) => n + 1);
      return;
    }
    if (pending?.audio) {
      pendingAudioRef.current = null;
      try {
        setAvatarState('speaking');
        await pending.audio.play();
        return;
      } catch (_) {
        setNeedsAudioResume(true);
        return;
      }
    }
    if (lastSpokenTextRef.current) {
      narrateText(lastSpokenTextRef.current);
    }
  }, [avatarMode, avatarVideoUrl, narrateText]);

  // Automatically unlock blocked audio/video on first user gesture anywhere in the room
  useEffect(() => {
    if (!needsAudioResume || isSpeakerMuted) return undefined;
    const onUserGesture = () => {
      handleResumeAudio();
    };
    window.addEventListener('pointerdown', onUserGesture, { once: true });
    window.addEventListener('keydown', onUserGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onUserGesture);
      window.removeEventListener('keydown', onUserGesture);
    };
  }, [needsAudioResume, isSpeakerMuted, handleResumeAudio]);

  const handleAvatarVideoEnded = useCallback(() => {
    setIsAudioPlaying(false);
    setAvatarState((prev) => (prev === 'listening' ? prev : 'listening'));
  }, []);

  const handleAvatarVideoError = useCallback((err) => {
    if (err?.name === 'NotAllowedError') {
      setNeedsAudioResume(true);
      return;
    }
    setAvatarMode('voice-only');
    setAvatarState((prev) => (prev === 'listening' ? prev : 'listening'));
  }, []);

  const modeLabel =
    config.interviewType === 'HR' ? 'HR & Behavioral' :
      config.track === 'core' ? 'Core Subject' :
        config.track === 'skill' ? 'Skill-Based' :
          config.track === 'resume' ? 'Resume-Based' : 'Role-Based';

  if (!hasQuestions) {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] py-10 px-4 bg-slate-100/90 dark:bg-[#0E1422]">
        <DatasetEmptyState
          onConfigure={() => setStage('configure')}
          roleTitle={config.roleTitle || modeLabel}
          difficulty={config.difficulty}
        />
      </div>
    );
  }

  return (
    <div
      ref={roomContainerRef}
      className={
        isFullscreen && (typeof document === 'undefined' || !document.fullscreenElement)
          ? 'fixed inset-0 z-[1080] overflow-y-auto bg-slate-100 dark:bg-[#0E1422] py-4 sm:py-6 px-3 sm:px-6 lg:px-8 transition-colors'
          : 'w-full min-h-[calc(100vh-5rem)] bg-slate-100/90 dark:bg-[#0E1422] py-3 sm:py-6 px-3 sm:px-6 lg:px-8 transition-colors'
      }
    >
      <div className="max-w-[1320px] mx-auto space-y-4 [container-type:inline-size]">

        {/* ── REFERENCE-MATCHED TOP HEADER BAR ── */}
        <header className="rounded-[16px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-sm font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] shrink-0">
              SkillVerse AI
            </span>
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border shrink-0 ${isOnline
              ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/40'
              : 'bg-amber-50 dark:bg-amber-950/35 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/40'
              }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span>{isOnline ? 'Live Interview' : 'Reconnecting'}</span>
            </span>
            <span className="hidden sm:inline-block h-4 w-px bg-slate-200 dark:bg-white/[0.1]" aria-hidden="true" />
            <span className="text-xs sm:text-sm text-slate-500 dark:text-[#B4BFD6] truncate">
              {config.track === 'core' ? 'Subject:' : 'Role:'}{' '}
              <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {config.roleTitle || modeLabel}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setTrainingMode((prev) => !prev)}
              title={trainingMode ? 'Switch to strict Real Interview mode' : 'Switch to Training Coach mode with live hints & encouragement'}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${trainingMode
                ? 'bg-indigo-50 dark:bg-[#202D4B] border-indigo-300/80 dark:border-[#809AFF]/50 text-indigo-700 dark:text-[#809AFF]'
                : 'bg-slate-100/90 dark:bg-[#1B2436] border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA]'
                }`}
            >
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{trainingMode ? 'Training Coach' : 'Real Interview'}</span>
            </button>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
              <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>{formatClock(sessionTimeLeft)}</span>
            </div>

            <span className="text-xs sm:text-sm font-medium text-[#64748B] dark:text-[#A8B5CA] tabular-nums">
              Question <strong className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{currentQuestionIndex + 1}</strong> of {questions.length}
            </span>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] text-slate-500 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        {(proctoringAlert || monitoring.gentleReminder) && (
          <div
            role="alert"
            className="rounded-[12px] border border-rose-300/90 dark:border-rose-500/50 bg-rose-50/95 dark:bg-rose-950/45 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-rose-800 dark:text-rose-200 shadow-xs"
          >
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
              <span>
                {proctoringAlert?.message || monitoring.gentleReminder}
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setProctoringAlert(null);
                monitoring.clearReminder();
              }}
              aria-label="Dismiss focus restriction notice"
              className="text-rose-600 dark:text-rose-300 hover:opacity-80 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ── MAIN WORKSPACE: VIDEO STAGE (LEFT) + QUESTION/ANSWER/CODE (RIGHT) ── */}
        <div className="grid min-w-0 grid-cols-1 gap-4 items-start [@container_(min-width:900px)]:grid-cols-[minmax(0,1.45fr)_minmax(380px,1fr)]">

          {/* LEFT 7 COLUMNS: LARGE 16:9 AI INTERVIEWER + CANDIDATE PIP + BOTTOM CONTROL BAR */}
          <div className="min-w-0 flex flex-col justify-between gap-3">
            {/* Large AI Interviewer Video Card (unmounts duplicate video layers while Stage Fullscreen is open) */}
            {!isStageFullscreen && (
              <div className="relative rounded-[18px] overflow-hidden border border-[#DCE3EE] dark:border-[#303C50] bg-slate-950 shadow-sm">
                <AIAvatar
                  state={avatarState}
                  personaId={activePersona.id}
                  interviewerName={activePersona.name}
                  videoUrl={avatarVideoUrl}
                  avatarMode={avatarMode}
                  isSpeakerMuted={isSpeakerMuted}
                  isAudioPlaying={isAudioPlaying}
                  lipSyncRef={lipSyncRef}
                  isStageFullscreen={isStageFullscreen}
                  onToggleStageFullscreen={() => setIsStageFullscreen((s) => !s)}
                  needsAudioResume={needsAudioResume}
                  onResumeAudio={handleResumeAudio}
                  resumePlayNonce={resumePlayNonce}
                  onVideoEnded={handleAvatarVideoEnded}
                  onVideoError={handleAvatarVideoError}
                  webrtcStream={webrtcStream}
                  muteWebrtcAudio={!isAudioPlaying || !['wav2lip256', 'musetalk_remote'].includes(avatarMode)}
                />
                {/* Top-left Expression & Interrupt Control */}
                <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex items-center gap-2">
                  {(avatarState === 'speaking' || avatarState === 'greeting' || avatarState === 'closing') && (
                    <button
                      type="button"
                      onClick={stopInterviewerSpeech}
                      className="px-3 min-h-8 rounded-full border border-white/25 bg-slate-950/80 hover:bg-slate-950 text-xs font-semibold text-white shadow-sm cursor-pointer transition-colors"
                    >
                      Speak now
                    </button>
                  )}
                </div>

                {/* Enlarged Candidate Camera PiP */}
                <div className="absolute bottom-2.5 right-2.5 z-10 w-[24%] max-w-44 aspect-video rounded-xl overflow-hidden border-2 border-white/30 bg-slate-900 shadow-lg">
                  {!isVideoMuted ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-medium">
                      Camera Off
                    </div>
                  )}
                  {/* Presence/Gaze Pill */}
                  <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-black/75 text-[10px] font-medium text-white">
                    {isVideoMuted
                      ? 'Cam Off'
                      : monitoring.multipleFaces
                        ? 'Multiple Faces'
                        : !monitoring.facePresent
                          ? 'No Face'
                          : monitoring.gazeState === 'away'
                            ? 'Look Screen'
                            : 'Focused'}
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Media & Session Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !isMicMuted;
                    setIsMicMuted(nextMuted);
                    if (!nextMuted && (!localStream || !localStream.getAudioTracks().some((t) => t.readyState === 'live'))) {
                      setMediaNonce((n) => n + 1);
                    }
                  }}
                  className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${isMicMuted
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                    }`}
                >
                  {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                  <span>{isMicMuted ? 'Mic Muted' : 'Microphone'}</span>
                </button>

                < button
                  type="button"
                  onClick={() => {
                    const nextMuted = !isVideoMuted;
                    setIsVideoMuted(nextMuted);
                    if (!nextMuted && (!localStream || !localStream.getVideoTracks().some((t) => t.readyState === 'live'))) {
                      setMediaNonce((n) => n + 1);
                    }
                  }}
                  className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${isVideoMuted
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                    }`}
                >
                  {isVideoMuted ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4 text-slate-700 dark:text-slate-200" />}
                  <span>{isVideoMuted ? 'Cam Off' : 'Camera'}</span>
                </button>

                < button
                  type="button"
                  onClick={() => setIsSpeakerMuted((s) => !s)}
                  title={isSpeakerMuted ? 'Unmute Speaker' : 'Mute Speaker'}
                  aria-label={isSpeakerMuted ? 'Unmute Speaker' : 'Mute Speaker'}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border cursor-pointer transition-colors ${isSpeakerMuted
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                    }`}
                >
                  {isSpeakerMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setShowDeviceSettings((p) => !p)}
                  title="Device Settings"
                  aria-label="Device Settings"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-[#64748B] dark:text-[#A8B5CA] hover:border-indigo-400 cursor-pointer"
                >
                  <Settings2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {needsAudioResume && (
                  <button
                    type="button"
                    onClick={handleResumeAudio}
                    className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Resume Voice</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => narrateText(followUpPrompt || currentQuestion?.question)}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Repeat Question</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsConfirmingEnd(true)}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                >
                  <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>End Interview</span>
                </button>
              </div>
            </div>

            {showDeviceSettings && (
              <div className="rounded-[14px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <select
                  value={selectedVideoId}
                  onChange={(e) => setSelectedVideoId(e.target.value)}
                  aria-label="Select camera"
                  className="h-9 px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {videoDevices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>
                  ))}
                </select>
                <select
                  value={selectedAudioId}
                  onChange={(e) => setSelectedAudioId(e.target.value)}
                  aria-label="Select microphone"
                  className="h-9 px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {audioDevices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Mic ${i + 1}`}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* RIGHT 5 COLUMNS: UNIFIED QUESTION + LIVE TRANSCRIPTION + ACTIONS CARD */}
          <div className="min-w-0 flex flex-col gap-4">
            <div className="min-w-0 rounded-2xl border border-app-border bg-app-card p-4 xl:p-5 flex flex-col gap-4 shadow-sm [overflow-wrap:anywhere]">
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/40">
                      {followUpPrompt ? 'Follow-up Question' : 'Current Question'}
                    </span>
                    <span className="text-xs font-mono text-slate-400 dark:text-[#77869D] tabular-nums">
                      {formatClock(questionTimeLeft)}
                    </span>
                  </div>

                  {isCodingAllowed && (
                    <button
                      type="button"
                      onClick={() => setCodingWorkspaceOpen(!isCodingWorkspaceOpen)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-xs font-semibold text-cyan-700 dark:text-cyan-300 cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isCodingWorkspaceOpen ? 'Hide Editor' : 'Code Editor'}</span>
                    </button>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {followUpPrompt || currentQuestion?.question}
                </h2>

                {coachingFeedback && (
                  <div
                    role="status"
                    className="rounded-xl border border-indigo-200/90 dark:border-[#344A7A] bg-indigo-50/80 dark:bg-[#1B2436] p-3.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-[#809AFF]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Gemini AI Coach Feedback</span>
                      </span>
                      {typeof coachingFeedback.confidenceScore === 'number' && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 tabular-nums">
                          {coachingFeedback.confidenceScore}% clarity
                        </span>
                      )}
                    </div>
                    {coachingFeedback.encouragement && (
                      <p className="text-slate-700 dark:text-[#F8FAFC] leading-snug">
                        {coachingFeedback.encouragement}
                      </p>
                    )}
                    {coachingFeedback.instructionalTip && (
                      <p className="text-slate-600 dark:text-[#A8B5CA] leading-snug">
                        <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Tip:</strong> {coachingFeedback.instructionalTip}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2.5 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="candidate-answer-input" className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Your Answer
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsDictationActive((d) => !d)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#A8B5CA] cursor-pointer"
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isDictationActive && !isMicMuted ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                    />
                    <span>{isDictationActive && !isMicMuted ? 'Live transcription' : 'Transcription paused'}</span>
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  id="candidate-answer-input"
                  value={candidateAnswer}
                  onChange={(e) => setCandidateAnswer(e.target.value)}
                  placeholder="Speak naturally or type your answer here..."
                  {...{ writingsuggestions: 'false' }}
                  data-ms-editor="false"
                  data-gramm="false"
                  data-enable-grammarly="false"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-w-0 h-[clamp(8rem,21svh,14rem)] overflow-y-auto p-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#0E1422] text-sm text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-none"
                />

                {interimTranscript && (
                  <p className="text-xs italic text-indigo-600 dark:text-indigo-400 px-1">
                    Hearing: &ldquo;{interimTranscript}&rdquo;
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </div>
                    <div className="flex items-center gap-1 h-5" aria-hidden="true">
                      {[0.35, 0.7, 1, 0.6, 0.85, 0.45, 0.8, 0.4].map((scale, idx) => (
                        <span
                          key={idx}
                          className="w-1 rounded-full bg-indigo-500 transition-[height] duration-75"
                          style={{ height: `${Math.max(4, Math.round((audioLevel / 100) * 18 * scale))}px` }}
                        />
                      ))}
                    </div>
                    <span className="sr-only">{isMicMuted ? 'Microphone muted' : 'Microphone level'}</span>
                  </div>

                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    {trainingMode && (
                      <button
                        type="button"
                        disabled={isSubmittingTurn || isEvaluating}
                        onClick={handleRequestCoachHint}
                        className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-amber-300/80 dark:border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/25 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100/70 dark:hover:bg-amber-950/40 disabled:opacity-50 cursor-pointer transition-colors"
                      >
                        <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Coach Hint</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isSubmittingTurn || isEvaluating}
                      onClick={() => handleSubmitAndAdvance(true)}
                      className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer shrink-0 transition-colors"
                    >
                      {isSubmittingTurn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>Send Answer</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-app-border flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSkipQuestion}
                  disabled={isSubmittingTurn || isEvaluating}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222E45] disabled:opacity-50 cursor-pointer transition-colors"
                >
                  <span>Skip</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmittingTurn || isEvaluating}
                  onClick={() => handleSubmitAndAdvance(false)}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer transition-colors"
                >
                  <span>{currentQuestionIndex + 1 >= questions.length ? 'Finish Interview' : 'Next Question'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Coding Workspace (only when enabled & allowed) */}
            {isCodingAllowed && isCodingWorkspaceOpen && (
              <div className="rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] overflow-hidden shadow-xs">
                <InterviewCodingPanel
                  problem={currentQuestion}
                  onCodeSubmitted={(payload) => {
                    recordCodeSubmission({
                      questionId: currentQuestion?.questionId || currentQuestion?.id,
                      ...payload,
                    });
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* End Interview Confirmation Modal */}
      {isConfirmingEnd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[20px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">End Interview Early?</h2>
                <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                  Your saved answers will be evaluated to generate your Scorecard.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsConfirmingEnd(false)}
                className="h-10 px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Resume Interview
              </button>
              <button
                type="button"
                disabled={isEvaluating}
                onClick={handleFinalizeSession}
                className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isEvaluating ? 'Generating Scorecard...' : 'End & View Scorecard'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Stage Fullscreen Mode (Portal over viewport, Android & Desktop safe) */}
      {isStageFullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Fullscreen Interview Video Stage"
            className="fixed inset-0 h-dvh overflow-hidden z-[1200] bg-[#0B1222] flex flex-col justify-between px-3 py-2.5 sm:px-5 sm:py-3.5 gap-2.5 sm:gap-3 animate-in fade-in duration-150 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]"
          >
            {/* Fullscreen Top Bar */}
            <div className="flex items-center justify-between gap-3 px-1 min-h-9 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-semibold text-emerald-300 shrink-0 tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Q{currentQuestionIndex + 1}/{questions.length}</span>
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#F4F6FC] truncate">
                  {config.roleTitle || modeLabel}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#11182B] border border-[#26334A] text-xs font-mono font-semibold text-[#F4F6FC] tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#96A8FF]" />
                  {formatClock(sessionTimeLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => setIsStageFullscreen(false)}
                  aria-label="Exit Fullscreen Stage"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#151E35] hover:bg-[#1E2B4A] border border-[#26334A] text-[#F4F6FC] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit</span>
                </button>
              </div>
            </div>

            {/* Full-Viewport Interviewer Stage + PiP */}
            <div className="relative flex-1 min-h-0 rounded-2xl overflow-hidden border border-[#26334A] bg-[#0B1222] shadow-2xl">
              <AIAvatar
                state={avatarState}
                personaId={activePersona.id}
                interviewerName={activePersona.name}
                videoUrl={avatarVideoUrl}
                avatarMode={avatarMode}
                isSpeakerMuted={isSpeakerMuted}
                isAudioPlaying={isAudioPlaying}
                lipSyncRef={lipSyncRef}
                isStageFullscreen={true}
                onToggleStageFullscreen={() => setIsStageFullscreen(false)}
                containerClassName="w-full h-full rounded-2xl"
                needsAudioResume={needsAudioResume}
                onResumeAudio={handleResumeAudio}
                resumePlayNonce={resumePlayNonce}
                onVideoEnded={handleAvatarVideoEnded}
                onVideoError={handleAvatarVideoError}
                webrtcStream={webrtcStream}
                muteWebrtcAudio={!isAudioPlaying || !['wav2lip256', 'musetalk_remote'].includes(avatarMode)}
              />

              {/* Live Question Subtitles + Voice Dictation Feedback Strip inside Fullscreen (clear above PiP & Name) */}
              <div className="absolute bottom-[78px] sm:bottom-[86px] left-3 right-3 sm:left-4 sm:right-72 z-10 pointer-events-none flex flex-col gap-2 items-start">
                {(interimTranscript || (!isMicMuted && isDictationActive && !isAudioPlaying)) && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#151E35]/85 backdrop-blur-md border border-[#748BFF]/40 text-[11px] text-[#DCE4FF] font-medium shadow-md max-w-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <span className="truncate">
                      {interimTranscript ? `You: ${interimTranscript}` : 'Mic listening — speak your answer...'}
                    </span>
                  </div>
                )}
                <div className="inline-block max-w-2xl px-4 py-2.5 rounded-xl bg-[#0B1222]/78 backdrop-blur-md border border-white/12 text-xs sm:text-sm text-[#F4F6FC] font-medium leading-snug shadow-lg">
                  {followUpPrompt || currentQuestion?.question}
                </div>
              </div>

              {/* Enlarged Candidate Camera PiP inside Fullscreen */}
              <div className="absolute bottom-3.5 right-3.5 z-10 w-36 sm:w-52 md:w-64 aspect-video rounded-xl overflow-hidden border border-white/25 bg-[#11182B] shadow-2xl">
                {!isVideoMuted ? (
                  <>
                    <video
                      ref={fullscreenVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />
                    <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-[#0B1222]/70 backdrop-blur-xs text-[10px] font-medium text-white/90">
                      You
                    </span>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#B4BFD6] text-[10px] font-medium">
                    Camera Off
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Controls Bar inside Fullscreen */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !isMicMuted;
                    setIsMicMuted(nextMuted);
                    if (!nextMuted && (!localStream || !localStream.getAudioTracks().some((t) => t.readyState === 'live'))) {
                      setMediaNonce((n) => n + 1);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${isMicMuted ? 'bg-rose-600 border-rose-500 text-white hover:bg-rose-500' : 'bg-[#11182B] border-[#26334A] text-[#F4F6FC] hover:bg-[#1A2540]'
                    }`}
                >
                  {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#96A8FF]" />}
                  <span>{isMicMuted ? 'Muted' : 'Mic'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsVideoMuted((v) => !v)}
                  className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${isVideoMuted ? 'bg-rose-600 border-rose-500 text-white hover:bg-rose-500' : 'bg-[#11182B] border-[#26334A] text-[#F4F6FC] hover:bg-[#1A2540]'
                    }`}
                >
                  {isVideoMuted ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4 text-[#B4BFD6]" />}
                  <span className="hidden sm:inline">{isVideoMuted ? 'Cam Off' : 'Camera'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSpeakerMuted((s) => !s)}
                  aria-label={isSpeakerMuted ? 'Unmute Speaker' : 'Mute Speaker'}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border cursor-pointer transition-colors ${isSpeakerMuted ? 'bg-amber-600 border-amber-500 text-white hover:bg-amber-500' : 'bg-[#11182B] border-[#26334A] text-[#F4F6FC] hover:bg-[#1A2540]'
                    }`}
                >
                  {isSpeakerMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#B4BFD6]" />}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {(avatarState === 'speaking' || avatarState === 'greeting' || avatarState === 'closing') && (
                  <button
                    type="button"
                    onClick={stopInterviewerSpeech}
                    className="h-10 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Interrupt
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => narrateText(followUpPrompt || currentQuestion?.question)}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#11182B] border border-[#26334A] hover:bg-[#1A2540] text-[#F4F6FC] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#96A8FF]" />
                  <span>Repeat</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsStageFullscreen(false);
                    setIsConfirmingEnd(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors shadow-xs"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  <span>End</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default RealTimeInterviewRoom;
