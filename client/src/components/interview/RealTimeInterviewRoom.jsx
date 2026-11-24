import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Clock,
  Sparkles,
  ArrowRight,
  Code2,
  AlertTriangle,
  Lightbulb,
  User,
  Bot,
  Volume2,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { DatasetEmptyState } from './DatasetEmptyState';
import { InterviewCodingPanel } from './InterviewCodingPanel';
import { AIAvatar } from './AIAvatar';
import { getInterviewerPersona } from '../../data/interviewerPersonas';

/**
 * SkillVerse AI — Clean Live Interview Room (Baseline)
 *
 * Implements a focused, professional workspace:
 * - Left: AI Interviewer visualizer and candidate video preview
 * - Right: Live question, timer, candidate verbal transcript / answer, and code execution panel
 * - Candidate-controlled pacing (Next Question button)
 * - Confirmation Modal on End Interview
 */
export const RealTimeInterviewRoom = () => {
  const {
    config,
    updateConfig,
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

  const questions = activeSession?.questions || [];
  const currentQuestion = questions[currentQuestionIndex] || null;
  const hasQuestions = questions.length > 0;

  // Media state
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(config.videoEnabled === false);
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [isConfirmingEnd, setIsConfirmingEnd] = useState(false);
  const [interviewerState, setInterviewerState] = useState('listening'); // 'speaking' | 'listening' | 'thinking'

  // Countdown timer based on configured duration (default 30 mins)
  const initialDurationSeconds = (config.duration || 30) * 60;
  const [timeLeft, setTimeLeft] = useState(initialDurationSeconds);

  const selectedPersona = getInterviewerPersona(
    config.interviewerPersona || config.avatarId || activeSession?.personaId || 'alex'
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Per-question timer (4m technical / 6m coding)
  const questionStandardSeconds = currentQuestion?.isCoding || config.codingRound ? 360 : 240;
  const [questionTimeLeft, setQuestionTimeLeft] = useState(questionStandardSeconds);

  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);

  // Initialize candidate camera preview
  useEffect(() => {
    let localStream = null;

    const startCamera = async () => {
      try {
        if (config.videoEnabled !== false) {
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
    };
  }, [config.videoEnabled]);

  // Handle video mute / unmute
  useEffect(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !isVideoMuted;
      });
    }
  }, [isVideoMuted]);

  // Overall interview timer & per-question timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishSession();
          return 0;
        }
        return prev - 1;
      });
      setElapsedSeconds((prev) => prev + 1);

      setQuestionTimeLeft((qPrev) => {
        if (qPrev <= 1) return 0;
        return qPrev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Reset per-question timer when question advances
  useEffect(() => {
    const qSec = currentQuestion?.isCoding || config.codingRound ? 360 : 240;
    setQuestionTimeLeft(qSec);
    setCandidateAnswer('');
  }, [currentQuestionIndex]);

  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleNextQuestion = () => {
    if (currentQuestion) {
      recordAnswerTurn({
        questionId: currentQuestion.id,
        questionText: currentQuestion.question || currentQuestion.title,
        candidateAnswer: candidateAnswer.trim() || 'Verbal answer provided during live session.',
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
    setIsConfirmingEnd(false);
    await finishInterview(elapsedSeconds);
  };

  return (
    <div className="w-full min-h-screen bg-transparent text-slate-900 dark:text-[#EDEDED] flex flex-col justify-between font-sans">
      {/* Top Header Bar */}
      <header className="bg-white/80 dark:bg-[#0C101A]/80 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.08] px-4 sm:px-6 py-3 shrink-0 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
            SV
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {config.roleTitle || 'Software Engineer'}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold uppercase font-mono">
                {config.interviewType || 'Technical'}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 font-mono hidden sm:inline">
                {config.difficulty || 'Medium'} Tier
              </span>
            </div>
          </div>
        </div>

        {/* Center: Live Countdown Timer & Question Progress */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] font-mono text-xs font-bold text-slate-900 dark:text-white shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{formatTimer(timeLeft)}</span>
          </div>

          {hasQuestions && (
            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium font-mono">
              <span>Question</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {currentQuestionIndex + 1} / {questions.length}
              </span>
            </div>
          )}
        </div>

        {/* Right: End Interview */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsConfirmingEnd(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 font-semibold text-xs transition-colors cursor-pointer"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">End Interview</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: AI Interviewer & Candidate Feed (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* AI Interviewer Representation */}
          <AIAvatar
            state={interviewerState}
            personaId={selectedPersona.id}
            interviewerName={selectedPersona.name}
            interviewerTitle={selectedPersona.title}
            className="min-h-[220px]"
          />

          {/* Candidate Video Feed */}
          <div className="relative rounded-2xl bg-slate-950 border border-slate-200 dark:border-white/[0.08] overflow-hidden aspect-video shadow-xs flex items-center justify-center">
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
                  <User className="w-5 h-5" />
                </div>
                <p className="text-xs font-medium text-slate-300">Candidate Camera Off</p>
              </div>
            )}

            {/* In-video hardware controls */}
            <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsMicMuted(!isMicMuted)}
                className={`p-2.5 rounded-full backdrop-blur-md transition-all cursor-pointer shadow-md ${
                  isMicMuted ? 'bg-rose-600 text-white' : 'bg-white/20 hover:bg-white/30 text-white'
                }`}
                title={isMicMuted ? 'Unmute' : 'Mute'}
              >
                {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsVideoMuted(!isVideoMuted)}
                className={`p-2.5 rounded-full backdrop-blur-md transition-all cursor-pointer shadow-md ${
                  isVideoMuted ? 'bg-rose-600 text-white' : 'bg-white/20 hover:bg-white/30 text-white'
                }`}
                title={isVideoMuted ? 'Turn Camera On' : 'Turn Camera Off'}
              >
                {isVideoMuted ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Question Workspace & Live Transcript Panel (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {hasQuestions ? (
            <div className="space-y-5">
              {/* Question Card */}
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 px-2.5 py-1 rounded-full font-mono">
                      Question {currentQuestionIndex + 1} of {questions.length}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 rounded-md font-mono">
                      {currentQuestion.topic || config.roleTitle}
                    </span>
                  </div>

                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-mono">
                    Time: {formatTimer(questionTimeLeft)}
                  </span>
                </div>

                {/* Question Statement */}
                <div className="space-y-2">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {currentQuestion.question || currentQuestion.title}
                  </h2>
                  {currentQuestion.hint && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50/70 dark:bg-white/[0.02] p-2.5 rounded-xl border border-slate-200/60 dark:border-white/[0.06] flex items-start gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>{currentQuestion.hint}</span>
                    </p>
                  )}
                </div>

                {/* Code Editor Launcher Bar */}
                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>Technical Coding Workspace</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCodingWorkspaceOpen(!isCodingWorkspaceOpen)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isCodingWorkspaceOpen
                        ? 'bg-slate-200 dark:bg-white/[0.1] text-slate-800 dark:text-slate-200'
                        : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-xs'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>{isCodingWorkspaceOpen ? 'Hide Editor' : 'Open Editor'}</span>
                  </button>
                </div>

                {/* Candidate Verbal / Written Answer Area */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-900 dark:text-white">
                    Answer Notes & Transcripts:
                  </label>
                  <textarea
                    rows={4}
                    value={candidateAnswer}
                    onChange={(e) => setCandidateAnswer(e.target.value)}
                    placeholder="Type notes or speak your technical reasoning into your microphone..."
                    className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50/50 dark:bg-black/30 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none leading-relaxed"
                  />
                </div>

                {/* Question Actions */}
                <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Click Next Question when you finish your answer.
                  </span>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                  >
                    <span>{currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Complete Interview'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Embedded Coding Panel */}
              {isCodingWorkspaceOpen && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200 dark:border-white/[0.08] shadow-md space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/[0.06]">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>Monaco Code Execution Sandbox</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setCodingWorkspaceOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
                        candidateAnswer: candidateAnswer || 'Code submitted via embedded sandbox.',
                        codeAnswer: submission.code,
                        durationSeconds: questionStandardSeconds - questionTimeLeft,
                      });
                    }}
                  />
                </div>
              )}
            </div>
          ) : (
            <DatasetEmptyState
              onConfigure={() => setStage('configure')}
              roleTitle={config.roleTitle}
              difficulty={config.difficulty}
            />
          )}
        </div>
      </main>

      {/* Confirmation Modal to End Interview */}
      {isConfirmingEnd && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0C101A] rounded-2xl border border-slate-200 dark:border-white/[0.08] p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Finish Mock Interview?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Ending the interview will compile your answers and generate your performance evaluation scorecard.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsConfirmingEnd(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={handleFinishSession}
                disabled={isEvaluating}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                {isEvaluating ? 'Evaluating...' : 'Yes, Finish Interview'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RealTimeInterviewRoom;
