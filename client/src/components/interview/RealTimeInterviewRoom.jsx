import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Clock,
  ArrowRight,
  Code2,
  AlertTriangle,
  Lightbulb,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { InterviewCodingPanel } from './InterviewCodingPanel';
import { DatasetEmptyState } from './DatasetEmptyState';

/**
 * SkillVerse AI — Live Interview Room
 *
 * - Left column: Candidate camera/mic preview & session overview
 * - Right column: Live question workspace, speech narration, voice dictation,
 *   candidate answers, and embedded Monaco coding workspace
 * - Displays DatasetEmptyState if no database/API questions are available (zero dummy questions)
 */
export const RealTimeInterviewRoom = () => {
  const {
    config,
    activeSession,
    currentQuestionIndex,
    advanceQuestion,
    recordAnswerTurn,
    finishInterview,
    setStage,
    isEvaluating,
    isCodingWorkspaceOpen,
    setCodingWorkspaceOpen,
  } = useInterviewStore();

  const questions = useMemo(() => {
    if (activeSession?.questions && activeSession.questions.length > 0) {
      return activeSession.questions;
    }
    return [];
  }, [activeSession?.questions]);

  const currentQuestion = questions[currentQuestionIndex] || questions[0] || null;
  const hasQuestions = questions.length > 0;

  // Media & transcript state
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(config.videoEnabled === false);
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isDictationActive, setIsDictationActive] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [isConfirmingEnd, setIsConfirmingEnd] = useState(false);
  const [isSpeakingQuestion, setIsSpeakingQuestion] = useState(false);

  // Timers
  const initialDurationSeconds = (config.duration || 30) * 60;
  const [timeLeft, setTimeLeft] = useState(initialDurationSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const questionStandardSeconds = currentQuestion?.isCoding || config.codingRound ? 360 : 240;
  const [questionTimeLeft, setQuestionTimeLeft] = useState(questionStandardSeconds);

  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recognitionRef = useRef(null);
  const latestFinishRef = useRef(null);

  // Detect SpeechRecognition support once
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      setIsSpeechSupported(Boolean(SR));
    }
  }, []);

  // Candidate camera initialization
  useEffect(() => {
    let localStream = null;

    const startCamera = async () => {
      try {
        if (config.videoEnabled !== false && navigator?.mediaDevices?.getUserMedia) {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 },
            audio: false,
          });
          mediaStreamRef.current = localStream;
          if (videoRef.current) {
            videoRef.current.srcObject = localStream;
          }
        }
      } catch (err) {
        console.warn('[InterviewRoom] Camera preview notice:', err.message);
        setIsVideoMuted(true);
      }
    };

    startCamera();

    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [config.videoEnabled]);

  useEffect(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !isVideoMuted;
      });
    }
  }, [isVideoMuted]);

  // Manage live Web Speech dictation when user activates voice dictation & mic is unmuted
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || !isDictationActive || isMicMuted) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_) {}
        recognitionRef.current = null;
      }
      setInterimTranscript('');
      return undefined;
    }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang =
      config.language === 'Hindi' || config.language === 'Hinglish' ? 'en-IN' : 'en-US';

    recognition.onresult = (event) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || '';
        if (res.isFinal) {
          finalChunk += `${transcript} `;
        } else {
          interim += transcript;
        }
      }

      if (finalChunk.trim()) {
        setCandidateAnswer((prev) => {
          const base = prev.trim();
          return base ? `${base} ${finalChunk.trim()}` : finalChunk.trim();
        });
      }
      setInterimTranscript(interim.trim());
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setIsDictationActive(false);
      }
    };

    recognition.onend = () => {
      // Auto-restart while user expects active dictation
      if (isDictationActive && !isMicMuted && recognitionRef.current === recognition) {
        try {
          recognition.start();
        } catch (_) {}
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (_) {}

    return () => {
      recognitionRef.current = null;
      try {
        recognition.stop();
      } catch (_) {}
      setInterimTranscript('');
    };
  }, [isDictationActive, isMicMuted, config.language]);

  // Close end-confirmation modal on Escape key
  useEffect(() => {
    if (!isConfirmingEnd) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsConfirmingEnd(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isConfirmingEnd]);

  // TTS question narration
  const speakQuestion = (text) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*#`_~[\]()]/g, ' ').replace(/\s+/g, ' ').trim();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const targetVoice =
        voices.find((v) => v.lang && v.lang.startsWith('en') && /natural|google|samantha|daniel/i.test(v.name)) ||
        voices.find((v) => v.lang && v.lang.startsWith('en')) ||
        voices[0];

      if (targetVoice) {
        utterance.voice = targetVoice;
      }

      utterance.onstart = () => {
        setIsSpeakingQuestion(true);
      };
      utterance.onend = () => {
        setIsSpeakingQuestion(false);
      };
      utterance.onerror = () => {
        setIsSpeakingQuestion(false);
      };

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('[InterviewRoom] Speech synthesis notice:', err.message);
      setIsSpeakingQuestion(false);
    }
  };

  const toggleSpeakQuestion = () => {
    if (isSpeakingQuestion) {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsSpeakingQuestion(false);
    } else if (currentQuestion) {
      speakQuestion(currentQuestion.question || currentQuestion.title);
    }
  };

  const handleNextQuestion = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingQuestion(false);

    if (currentQuestion) {
      recordAnswerTurn({
        questionId: currentQuestion.id,
        questionText: currentQuestion.question || currentQuestion.title,
        candidateAnswer: candidateAnswer.trim(),
        durationSeconds: questionStandardSeconds - questionTimeLeft,
      });
    }

    if (currentQuestionIndex < questions.length - 1) {
      advanceQuestion();
    } else {
      setIsConfirmingEnd(true);
    }
  };

  const handleFinishSession = async () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsDictationActive(false);

    if (currentQuestion && candidateAnswer.trim()) {
      recordAnswerTurn({
        questionId: currentQuestion.id,
        questionText: currentQuestion.question || currentQuestion.title,
        candidateAnswer: candidateAnswer.trim(),
        durationSeconds: questionStandardSeconds - questionTimeLeft,
      });
    }
    setIsConfirmingEnd(false);
    await finishInterview(elapsedSeconds);
  };

  latestFinishRef.current = handleFinishSession;

  // Countdown interval
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          latestFinishRef.current?.();
          return 0;
        }
        return prev - 1;
      });
      setElapsedSeconds((prev) => prev + 1);
      setQuestionTimeLeft((qPrev) => (qPrev <= 1 ? 0 : qPrev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Reset per-question timer & narrate on question change
  useEffect(() => {
    const qSec = currentQuestion?.isCoding || config.codingRound ? 360 : 240;
    setQuestionTimeLeft(qSec);
    setCandidateAnswer('');
    setInterimTranscript('');

    if (currentQuestion) {
      const qText = currentQuestion.question || currentQuestion.title;
      speakQuestion(qText);
    }
  }, [currentQuestionIndex]);

  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const progressPercentage = hasQuestions
    ? Math.round(((currentQuestionIndex + 1) / questions.length) * 100)
    : 0;

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col justify-between font-sans text-slate-900 dark:text-[#EDEDED]">
      {/* Session Header Bar */}
      <header className="bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.08] px-4 sm:px-6 py-3 shrink-0 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/40 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live</span>
          </span>
          <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
            {config.roleTitle || 'Software Developer'}
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 font-medium hidden sm:inline">
            {config.difficulty || 'Medium'}
          </span>
        </div>

        {/* Live Session Clock & Step Counter */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
            <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>{formatTimer(timeLeft)}</span>
          </div>

          {hasQuestions && (
            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-medium tabular-nums">
              <span>Question</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {currentQuestionIndex + 1} / {questions.length}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsConfirmingEnd(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 font-semibold text-xs transition-colors duration-150 cursor-pointer"
          >
            <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">End Interview</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      {!hasQuestions ? (
        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <DatasetEmptyState
            roleTitle={config.roleTitle}
            difficulty={config.difficulty}
            onConfigure={() => setStage('configure')}
          />
        </main>
      ) : (
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Candidate Video & Session Controls (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Candidate Video Preview */}
          <div className="relative rounded-2xl bg-slate-950 border border-slate-200 dark:border-white/[0.08] overflow-hidden aspect-video shadow-2xs flex items-center justify-center">
            {config.videoEnabled !== false && !isVideoMuted ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover transform -scale-x-100"
              />
            ) : (
              <div className="text-center space-y-2 p-4 text-slate-400">
                <div className="w-10 h-10 mx-auto rounded-full bg-white/10 flex items-center justify-center text-slate-300">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-slate-300">Candidate Camera Off</p>
              </div>
            )}

            <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsMicMuted(!isMicMuted)}
                aria-label={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`p-2.5 rounded-full backdrop-blur-md transition-colors duration-150 cursor-pointer shadow-md ${
                  isMicMuted ? 'bg-rose-600 text-white' : 'bg-slate-900/75 hover:bg-slate-800 text-white border border-white/15'
                }`}
              >
                {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsVideoMuted(!isVideoMuted)}
                aria-label={isVideoMuted ? 'Turn camera on' : 'Turn camera off'}
                className={`p-2.5 rounded-full backdrop-blur-md transition-colors duration-150 cursor-pointer shadow-md ${
                  isVideoMuted ? 'bg-rose-600 text-white' : 'bg-slate-900/75 hover:bg-slate-800 text-white border border-white/15'
                }`}
              >
                {isVideoMuted ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Session Details Card */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0B0F17] border border-slate-200 dark:border-white/[0.08] space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Session Context
              </span>
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                {config.language || 'English'}
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Target Role</dt>
                <dd className="font-semibold text-slate-900 dark:text-white truncate text-right">
                  {config.roleTitle || 'Software Developer'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Difficulty</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {config.difficulty || 'Medium'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Question Time</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatTimer(questionTimeLeft)}
                </dd>
              </div>
            </dl>

            {Array.isArray(config.selectedTechnologies) && config.selectedTechnologies.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex flex-wrap gap-1.5">
                {config.selectedTechnologies.slice(0, 6).map((tech) => (
                  <span
                    key={tech}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.05] text-[11px] font-medium text-slate-700 dark:text-slate-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Question Workspace & Code Sandbox (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {currentQuestion && (
            <div className="space-y-5">
              {/* Question Workspace Card */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0B0F17] border border-slate-200 dark:border-white/[0.08] shadow-2xs space-y-4">
                {/* Progress Strip */}
                <div className="space-y-3 border-b border-slate-100 dark:border-white/[0.06] pb-3.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/40 px-2.5 py-1 rounded-md tabular-nums">
                        Question {currentQuestionIndex + 1} of {questions.length}
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/[0.06] px-2.5 py-1 rounded-md">
                        {currentQuestion.topic || config.roleTitle}
                      </span>
                      {currentQuestion.isCoding && (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/40 px-2 py-0.5 rounded-md">
                          Coding Task
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={toggleSpeakQuestion}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer border ${
                          isSpeakingQuestion
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        {isSpeakingQuestion ? (
                          <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        )}
                        <span>{isSpeakingQuestion ? 'Stop Voice' : 'Read Aloud'}</span>
                      </button>

                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {formatTimer(questionTimeLeft)}
                      </span>
                    </div>
                  </div>

                  {/* Subtle Question Progress Bar */}
                  <div
                    role="progressbar"
                    aria-label="Interview question progress"
                    aria-valuenow={progressPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="w-full h-1 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden"
                  >
                    <div
                      className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300 ease-out rounded-full"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>
                </div>

                {/* Question Prompt & Hint */}
                <div className="space-y-3">
                  <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                    {currentQuestion.question || currentQuestion.title}
                  </h1>
                  {currentQuestion.hint && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.02] p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.06] flex items-start gap-2 leading-relaxed">
                      <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{currentQuestion.hint}</span>
                    </div>
                  )}
                </div>

                {/* Code Editor Toggle Bar */}
                <div
                  className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                    currentQuestion.isCoding
                      ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200/80 dark:border-indigo-800/40'
                      : 'bg-slate-50 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    <span>
                      {currentQuestion.isCoding
                        ? 'Coding Workspace Recommended'
                        : 'Technical Code Sandbox'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCodingWorkspaceOpen(!isCodingWorkspaceOpen)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5 ${
                      isCodingWorkspaceOpen
                        ? 'bg-slate-200 dark:bg-white/[0.1] text-slate-900 dark:text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isCodingWorkspaceOpen ? 'Hide Code Editor' : 'Open Code Editor'}</span>
                  </button>
                </div>

                {/* Candidate Answer Input & Real Voice Dictation */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label
                      htmlFor="candidate-answer-input"
                      className="text-xs font-semibold text-slate-900 dark:text-white"
                    >
                      Your Answer
                    </label>

                    <div className="flex items-center gap-2">
                      {isSpeechSupported && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isMicMuted) setIsMicMuted(false);
                            setIsDictationActive((prev) => !prev);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors duration-150 cursor-pointer ${
                            isDictationActive && !isMicMuted
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40'
                              : 'bg-white dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <Mic className={`w-3 h-3 ${isDictationActive && !isMicMuted ? 'animate-pulse text-emerald-500' : ''}`} aria-hidden="true" />
                          <span>
                            {isDictationActive && !isMicMuted ? 'Listening to Voice...' : 'Start Voice Dictation'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    id="candidate-answer-input"
                    rows={4}
                    value={candidateAnswer}
                    onChange={(e) => setCandidateAnswer(e.target.value)}
                    placeholder="Type your response here or enable Voice Dictation to transcribe as you speak..."
                    className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50/50 dark:bg-black/30 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-y leading-relaxed"
                  />

                  {interimTranscript && (
                    <p className="text-xs italic text-indigo-600 dark:text-indigo-400 px-1">
                      Transcribing: &ldquo;{interimTranscript}&rdquo;
                    </p>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Leave blank to skip, or click Next Question when ready.
                  </span>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm shadow-xs transition-colors duration-150 cursor-pointer"
                  >
                    <span>
                      {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Complete Interview'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Embedded Monaco Coding Panel */}
              {isCodingWorkspaceOpen && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0B0F17] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/[0.06]">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <span>Monaco Code Sandbox</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setCodingWorkspaceOpen(false)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                    >
                      Close Editor
                    </button>
                  </div>

                  <InterviewCodingPanel
                    problem={currentQuestion}
                    onCodeSubmitted={(submission) => {
                      recordAnswerTurn({
                        questionId: currentQuestion.id,
                        questionText: currentQuestion.question || currentQuestion.title,
                        candidateAnswer: candidateAnswer.trim(),
                        codeAnswer: submission.code,
                        durationSeconds: questionStandardSeconds - questionTimeLeft,
                      });
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      )}

      {/* Accessible Confirmation Modal to End Interview */}
      {isConfirmingEnd && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="end-interview-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#0B0F17] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-6 shadow-2xl space-y-4">
            <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h2 id="end-interview-title" className="text-base font-bold text-slate-900 dark:text-white">
                Finish Mock Interview?
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Ending the interview will save all your recorded answers and generate your clean Q&A report with detailed explanations from the question database.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsConfirmingEnd(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                Continue Session
              </button>
              <button
                type="button"
                onClick={handleFinishSession}
                disabled={isEvaluating}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isEvaluating ? 'Saving Report...' : 'Yes, Finish Interview'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RealTimeInterviewRoom;
