import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Square,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Award,
  TrendingUp,
  RotateCcw,
  MessageSquare,
  Flame,
  BookOpen,
  Briefcase,
  Layers,
  Send,
  Clock,
  Target,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Code2,
  Users,
  Compass,
  FileText,
  Search,
  Zap,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import {
  PRACTICE_CATEGORIES,
  PRACTICE_PROMPTS,
  VOCABULARY_POWER_WORDS,
  analyzeSpeechTranscript,
  getSavedSessions,
  saveSessionRecord,
} from '../services/communicationCoachService';
import { interviewService } from '../services/interviewService';
import { cn } from '../utils/cn';

export const CommunicationCoachPage = () => {
  const navigate = useNavigate();

  // Navigation tab state: 'voice-studio' | 'questions' | 'vocabulary' | 'history'
  const [activeTab, setActiveTab] = useState('voice-studio');

  // Active scenario prompt
  const [selectedPrompt, setSelectedPrompt] = useState(PRACTICE_PROMPTS[0]);

  // Voice recording & Speech recognition state
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);
  const [isPlayingPromptAudio, setIsPlayingPromptAudio] = useState(false);
  const [isPlayingModelAudio, setIsPlayingModelAudio] = useState(false);

  // Analysis Result
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Saved sessions history
  const [sessions, setSessions] = useState([]);

  // Category filters for library & vocabulary
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [vocabSearch, setVocabSearch] = useState('');

  // Refs for SpeechRecognition, interval timer and Fish Audio player
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const audioRef = useRef(null);

  // Load session history on mount
  useEffect(() => {
    setSessions(getSavedSessions());
  }, []);

  // Initialize SpeechRecognition if available in browser
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript + ' ';
        }
        setTranscript(currentTranscript);
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error !== 'no-speech') {
          setIsRecording(false);
        }
      };

      recognition.onend = () => {
        // If still flagged as recording, restart (some browsers auto-close)
        if (isRecording) {
          try {
            recognition.start();
          } catch {
            // ignore
          }
        }
      };

      recognitionRef.current = recognition;
    } else {
      setIsSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Timer effect when recording
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRecording]);

  // Toggle Recording
  const handleToggleRecording = () => {
    if (isRecording) {
      // Stop recording
      setIsRecording(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      // Auto analyze if transcript has words
      if (transcript.trim().length > 10) {
        handleRunAnalysis();
      }
    } else {
      // Start recording
      setAnalysisResult(null);
      setRecordingSeconds(0);
      setIsRecording(true);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (err) {
          console.warn('Could not start recognition:', err);
        }
      }
    }
  };

  // Run AI Speech Analysis
  const handleRunAnalysis = () => {
    if (!transcript.trim()) return;
    setIsAnalyzing(true);

    setTimeout(() => {
      const result = analyzeSpeechTranscript({
        transcript,
        prompt: selectedPrompt,
        durationSeconds: Math.max(15, recordingSeconds),
      });

      setAnalysisResult(result);
      setIsAnalyzing(false);

      // Save to sessions history
      const newRecord = {
        id: `sess-${Date.now()}`,
        title: selectedPrompt.title,
        date: 'Just now',
        overallScore: result.overallScore,
        fluencyScore: result.fluencyScore,
        grammarScore: result.grammarScore,
        vocabularyScore: result.vocabularyScore,
        impactScore: result.impactScore,
        wpm: result.wpm,
        fillerCount: result.fillerCount,
        durationSeconds: Math.max(15, recordingSeconds),
      };

      const updated = saveSessionRecord(newRecord);
      setSessions(updated);
    }, 600);
  };

  // Web Speech fallback for Communication Coach
  const fallbackWebSpeech = (text, type = 'prompt') => {
    if (!('speechSynthesis' in window)) {
      setIsPlayingPromptAudio(false);
      setIsPlayingModelAudio(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95; // Natural interview pace
    utterance.pitch = 1.0;
    utterance.lang = 'en-US';

    if (type === 'prompt') {
      setIsPlayingPromptAudio(true);
      utterance.onend = () => setIsPlayingPromptAudio(false);
      utterance.onerror = () => setIsPlayingPromptAudio(false);
    } else {
      setIsPlayingModelAudio(true);
      utterance.onend = () => setIsPlayingModelAudio(false);
      utterance.onerror = () => setIsPlayingModelAudio(false);
    }

    window.speechSynthesis.speak(utterance);
  };

  // Text-To-Speech (TTS) using Fish Audio (with Web Speech fallback)
  const handleSpeakText = async (text, type = 'prompt') => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setIsPlayingPromptAudio(false);
      setIsPlayingModelAudio(false);
      return;
    }

    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setIsPlayingPromptAudio(false);
      setIsPlayingModelAudio(false);
      return;
    }

    if (type === 'prompt') {
      setIsPlayingPromptAudio(true);
    } else {
      setIsPlayingModelAudio(true);
    }

    try {
      const audioUrl = await interviewService.getSpeechAudio(text);
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.onended = () => {
          audioRef.current = null;
          setIsPlayingPromptAudio(false);
          setIsPlayingModelAudio(false);
        };
        audio.onerror = () => {
          audioRef.current = null;
          fallbackWebSpeech(text, type);
        };
        await audio.play();
        return;
      }
    } catch (err) {
      console.warn('Fish Audio speech synthesis error in Communication Coach:', err);
    }

    fallbackWebSpeech(text, type);
  };

  // Format seconds to mm:ss
  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Quick statistics computed from sessions
  const avgOverallScore =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.overallScore, 0) / sessions.length)
      : 84;
  const totalSpeakingMins =
    sessions.length > 0
      ? (sessions.reduce((acc, s) => acc + (s.durationSeconds || 60), 0) / 60).toFixed(1)
      : '18.5';
  const avgWpm =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + (s.wpm || 125), 0) / sessions.length)
      : 128;

  // Filtered library questions
  const filteredPrompts = PRACTICE_PROMPTS.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  });

  // Filtered vocabulary
  const filteredVocab = VOCABULARY_POWER_WORDS.filter((v) => {
    const q = vocabSearch.toLowerCase();
    return (
      v.informal.toLowerCase().includes(q) ||
      v.elevated.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col min-h-0 space-y-4 sm:space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Hero Bar (Two-Tier Layout) */}
      <header className="z-10 bg-white dark:bg-[#161D2E] backdrop-blur-xl border border-slate-200/90 dark:border-[#303C50] rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7 shadow-sm space-y-3.5 sm:space-y-5 transition-colors">
        {/* Top Tier: Branding & Quick Context */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 shadow-inner">
              <Mic className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  AI Communication Coach
                </h1>
                <span className="text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shadow-xs">
                  <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-500 dark:text-emerald-400" />
                  Voice AI Studio
                </span>
                <span className="hidden sm:flex text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Real-Time Speech Telemetry
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6] pt-1 font-medium">
                Master spoken English, technical interview pitches, STAR-method storytelling, and executive presence.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto flex-wrap">
            <Button
              variant="outline"
              size="md"
              onClick={() => navigate('/app/dashboard')}
              leftIcon={<ArrowLeft className="w-4 h-4 text-emerald-500" />}
              className="border-slate-300 dark:border-[#303C50] hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-[#F8FAFC] text-xs sm:text-sm font-semibold bg-slate-50 dark:bg-[#1B2436] shadow-xs h-9 sm:h-auto px-3 sm:px-4 py-1.5 sm:py-2"
            >
              Back to Dashboard
            </Button>
          </div>
        </div>

        {/* Bottom Tier: Full-Width Symmetrical Navigation Strip */}
        <div className="pt-2.5 sm:pt-3 border-t border-slate-200/80 dark:border-[#303C50]/60">
          <nav
            aria-label="Communication Coach Navigation"
            className="flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 bg-slate-100/90 dark:bg-[#111A29] rounded-xl sm:rounded-2xl border border-slate-200 dark:border-[#303C50] overflow-x-auto no-scrollbar"
          >
            {[
              { id: 'voice-studio', label: 'Voice Practice Studio', icon: Mic, badge: 'Live AI' },
              { id: 'questions', label: 'Scenario Library', icon: BookOpen, badge: `${PRACTICE_PROMPTS.length} Topics` },
              { id: 'vocabulary', label: 'Vocabulary & Power Words', icon: Sparkles },
              { id: 'history', label: 'Speech Analytics & Log', icon: TrendingUp, badge: `${sessions.length} Runs` },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'shrink-0 sm:flex-1 sm:min-w-[140px] flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap',
                    isActive
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm shadow-emerald-500/25 scale-[1.01]'
                      : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/5'
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={cn(
                        'text-[10px] px-2 py-0.5 rounded-full font-mono font-bold leading-none',
                        isActive
                          ? 'bg-black/20 text-slate-950'
                          : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30'
                      )}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 2. Compact Longitudinal Telemetry Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#B4BFD6]">
            <span>Average Fluency</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
            {avgOverallScore}%
          </p>
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            Placement Ready Benchmark
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#B4BFD6]">
            <span>Speaking Cadence</span>
            <Clock className="w-4 h-4 text-teal-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
            {avgWpm} <span className="text-sm font-bold text-slate-500 font-mono">WPM</span>
          </p>
          <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
            Optimal Professional Band (120-150)
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#B4BFD6]">
            <span>Speech Practice Time</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
            {totalSpeakingMins} <span className="text-sm font-bold text-slate-500 font-mono">Mins</span>
          </p>
          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            Across {sessions.length} Recorded Sessions
          </span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#B4BFD6]">
            <span>Filler Word Control</span>
            <Target className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
            Low <span className="text-sm font-bold text-slate-500 font-mono">(&lt;2/session)</span>
          </p>
          <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
            High Composure Rate
          </span>
        </div>
      </div>

      {/* 3. Main Dynamic Tab Workspace View */}
      <main className="min-h-0 space-y-6">
        {/* ==============================================================
            TAB 1: LIVE VOICE PRACTICE STUDIO
            ============================================================== */}
        {activeTab === 'voice-studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 Cols: Active Scenario Context & Guidance */}
            <div className="lg:col-span-5 space-y-6">
              {/* Active Scenario Card */}
              <div className="p-6 sm:p-7 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-5 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <Badge variant="brand" size="md">
                    {selectedPrompt.difficulty}
                  </Badge>
                  <span className="text-xs font-mono font-bold text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    Target: {selectedPrompt.timeLimit}s
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-snug">
                    {selectedPrompt.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6] leading-relaxed font-medium">
                    {selectedPrompt.context}
                  </p>
                </div>

                {/* Prompt Box with Audio Listen action */}
                <div className="p-4 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      Interviewer Prompt
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSpeakText(selectedPrompt.promptText, 'prompt')}
                      className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 dark:hover:text-emerald-200 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {isPlayingPromptAudio ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-rose-500" /> Stop Audio
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-emerald-500" /> Read Prompt Aloud
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-[#F4F6FC] leading-relaxed italic">
                    &ldquo;{selectedPrompt.promptText}&rdquo;
                  </p>
                </div>

                {/* Key Points Checklist */}
                <div className="space-y-2.5 pt-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                    Essential Points to Cover:
                  </span>
                  <div className="space-y-2">
                    {selectedPrompt.keyPointsToCover.map((pt, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-[#A8B5CA]">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Scenario Picker */}
                <div className="pt-3 border-t border-slate-100 dark:border-[#303C50] space-y-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-[#B4BFD6] block">
                    Quick Scenario Switch:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PRACTICE_PROMPTS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPrompt(p);
                          setTranscript('');
                          setAnalysisResult(null);
                        }}
                        className={cn(
                          'px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer border',
                          selectedPrompt.id === p.id
                            ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-2xs font-extrabold'
                            : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-[#A8B5CA] border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
                        )}
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Live Recording & Speech-to-Text Station */}
            <div className="lg:col-span-7 space-y-6">
              {/* Live Microphone Recording Station */}
              <div className="p-6 sm:p-8 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-6 shadow-xs relative overflow-hidden">
                {/* Visualizer Ambient Mesh */}
                {isRecording && (
                  <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
                )}

                {/* Top Station Status Row */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        'w-3.5 h-3.5 rounded-full transition-all',
                        isRecording ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'
                      )}
                    />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      {isRecording ? 'Microphone Active — Listening...' : 'Speech Studio Idle'}
                    </span>
                  </div>

                  {/* Timer & Word Count */}
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 font-mono text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5 shadow-2xs">
                      <Clock className="w-3.5 h-3.5 text-emerald-500" />
                      {formatTimer(recordingSeconds)}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500 dark:text-[#B4BFD6]">
                      {transcript.trim() ? transcript.trim().split(/\s+/).length : 0} Words
                    </span>
                  </div>
                </div>

                {/* Audio Waveform Animation (Live When Recording) */}
                <div className="h-14 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center gap-1.5 px-4 overflow-hidden">
                  {[40, 75, 30, 90, 60, 100, 45, 80, 50, 95, 35, 70, 85, 40, 65, 90, 55, 30, 75, 45].map((h, i) => (
                    <div
                      key={i}
                      className={cn(
                        'w-1.5 rounded-full transition-all duration-150',
                        isRecording
                          ? 'bg-gradient-to-t from-emerald-600 to-teal-400'
                          : 'bg-slate-300 dark:bg-white/10'
                      )}
                      style={{
                        height: isRecording ? `${Math.max(15, (h * (i % 2 === 0 ? 0.9 : 1.2)) % 100)}%` : '20%',
                        animation: isRecording ? `pulse 1.2s ease-in-out ${i * 0.08}s infinite` : 'none',
                      }}
                    />
                  ))}
                </div>

                {/* Speech Transcript Textarea */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-[#A8B5CA] uppercase tracking-wider">
                      Spoken Answer Transcript:
                    </label>
                    <span className="text-[11px] text-slate-400 font-medium">
                      Web Speech-to-Text active • You can also edit or type directly
                    </span>
                  </div>

                  <textarea
                    rows={6}
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder={
                      isRecording
                        ? 'Listening to your microphone... Start answering the prompt naturally.'
                        : 'Click "Start Speaking" or type your spoken answer here to evaluate grammar, fluency, vocabulary, and STAR structure.'
                    }
                    className="w-full text-sm sm:text-base p-4 sm:p-5 rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 transition-all resize-none leading-relaxed shadow-inner"
                  />
                </div>

                {/* Recording Controls */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleToggleRecording}
                      className={cn(
                        'px-6 py-3.5 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-md transition-all cursor-pointer',
                        isRecording
                          ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30 animate-pulse'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black shadow-emerald-500/25'
                      )}
                    >
                      {isRecording ? (
                        <>
                          <Square className="w-4 h-4 fill-white" />
                          <span>Stop & Evaluate</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" />
                          <span>Start Speaking</span>
                        </>
                      )}
                    </button>

                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => {
                        setTranscript('');
                        setAnalysisResult(null);
                        setRecordingSeconds(0);
                      }}
                      leftIcon={<RotateCcw className="w-4 h-4" />}
                      disabled={!transcript && !isRecording}
                      className="border-slate-300 dark:border-app-border text-slate-700 dark:text-[#A8B5CA] text-xs sm:text-sm font-semibold rounded-xl"
                    >
                      Clear
                    </Button>
                  </div>

                  {!isRecording && transcript.trim().length > 10 && (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={handleRunAnalysis}
                      disabled={isAnalyzing}
                      leftIcon={<Sparkles className="w-4 h-4 text-amber-300" />}
                      className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md shadow-emerald-500/20"
                    >
                      {isAnalyzing ? 'Analyzing Speech...' : 'Analyze Speech Quality'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Instant AI Evaluation Report (Appears after analysis) */}
              {analysisResult && (
                <div className="p-6 sm:p-8 rounded-3xl border border-emerald-500/30 bg-white dark:bg-app-card space-y-6 shadow-sm animate-in fade-in">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#303C50]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base sm:text-lg font-black text-[#0F172A] dark:text-[#F8FAFC]">
                          AI Diagnostic Speech Scorecard
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                          Deterministic evaluation based on FAANG placement benchmarks
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                        {analysisResult.overallScore}/100
                      </span>
                    </div>
                  </div>

                  {/* 4 Core Pillars Score Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-center space-y-1">
                      <span className="text-xs text-slate-500 dark:text-[#B4BFD6] font-bold block">Fluency</span>
                      <p className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono">{analysisResult.fluencyScore}%</p>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">{analysisResult.wpm} WPM</span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-center space-y-1">
                      <span className="text-xs text-slate-500 dark:text-[#B4BFD6] font-bold block">Grammar</span>
                      <p className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono">{analysisResult.grammarScore}%</p>
                      <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold">Structured</span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-center space-y-1">
                      <span className="text-xs text-slate-500 dark:text-[#B4BFD6] font-bold block">Vocabulary</span>
                      <p className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono">{analysisResult.vocabularyScore}%</p>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold">Technical</span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-center space-y-1">
                      <span className="text-xs text-slate-500 dark:text-[#B4BFD6] font-bold block">Fillers</span>
                      <p className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono">{analysisResult.fillerCount}</p>
                      <span className={cn('text-[10px] font-semibold', analysisResult.fillerCount > 2 ? 'text-amber-500' : 'text-emerald-500')}>
                        {analysisResult.fillerCount > 2 ? 'Needs Reduction' : 'Well Controlled'}
                      </span>
                    </div>
                  </div>

                  {/* Feedback Summary */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#A8B5CA] flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                      Executive Coach Verdict:
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-[#A8B5CA] leading-relaxed font-medium">
                      {analysisResult.feedback}
                    </p>
                  </div>

                  {/* Strengths & Improvements */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        Identified Strengths:
                      </span>
                      <ul className="space-y-1.5">
                        {analysisResult.strengths.map((s, idx) => (
                          <li key={idx} className="text-xs text-slate-700 dark:text-[#A8B5CA] flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                        High-Impact Improvements:
                      </span>
                      <ul className="space-y-1.5">
                        {analysisResult.improvements.map((imp, idx) => (
                          <li key={idx} className="text-xs text-slate-700 dark:text-[#A8B5CA] flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                            <span>{imp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Ideal Model Answer with TTS */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-500/[0.04] to-emerald-500/[0.04] border border-purple-500/20 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                        STAR-Method Elevated Response Model:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSpeakText(selectedPrompt.idealModelAnswer, 'model')}
                        className="text-xs font-bold text-purple-700 dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {isPlayingModelAudio ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-rose-500" /> Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-purple-500" /> Hear Model Delivery
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium italic">
                      &ldquo;{selectedPrompt.idealModelAnswer}&rdquo;
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==============================================================
            TAB 2: SCENARIO & INTERVIEW PROMPTS LIBRARY
            ============================================================== */}
        {activeTab === 'questions' && (
          <div className="space-y-6">
            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
              {PRACTICE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap border',
                    selectedCategory === cat.id
                      ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-sm'
                      : 'bg-white dark:bg-app-card text-slate-700 dark:text-[#A8B5CA] border-slate-200 dark:border-app-border hover:border-emerald-500/40'
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Questions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredPrompts.map((p) => (
                <div
                  key={p.id}
                  className="p-6 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-4 hover:border-emerald-500/50 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="brand" size="sm">
                        {p.difficulty}
                      </Badge>
                      <span className="text-xs font-mono font-bold text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-500" />
                        {p.timeLimit}s Target
                      </span>
                    </div>

                    <h4 className="text-base sm:text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                      {p.title}
                    </h4>

                    <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A8B5CA] italic leading-relaxed">
                      &ldquo;{p.promptText}&rdquo;
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-[#303C50] space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Focus Areas:
                      </span>
                      <ul className="space-y-1">
                        {p.keyPointsToCover.slice(0, 3).map((pt, i) => (
                          <li key={i} className="text-xs text-slate-700 dark:text-[#A8B5CA] flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                            <span className="truncate">{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-[#303C50] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleSpeakText(p.promptText, 'prompt')}
                      className="text-xs font-bold text-slate-600 dark:text-[#B4BFD6] hover:text-emerald-500 flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Listen
                    </button>

                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedPrompt(p);
                        setActiveTab('voice-studio');
                      }}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs px-4"
                    >
                      Practice Scenario
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==============================================================
            TAB 3: VOCABULARY & POWER WORDS BOOSTER
            ============================================================== */}
        {activeTab === 'vocabulary' && (
          <div className="space-y-6">
            {/* Search Bar & Context */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-white dark:bg-app-card border border-slate-200/90 dark:border-app-border shadow-2xs">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                  Executive Vocabulary & Phrase Transformer
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6] font-medium">
                  Replace informal college slang with high-impact, technical engineering terminology.
                </p>
              </div>

              <div className="relative min-w-[260px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={vocabSearch}
                  onChange={(e) => setVocabSearch(e.target.value)}
                  placeholder="Search phrases or categories..."
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-app-input text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 shadow-2xs"
                />
              </div>
            </div>

            {/* Vocabulary Phrase Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredVocab.map((v, i) => (
                <div
                  key={i}
                  className="p-6 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-4 hover:border-emerald-500/40 transition-all flex flex-col justify-between shadow-2xs"
                >
                  <div className="space-y-3">
                    <Badge variant="brand" size="sm">
                      {v.category}
                    </Badge>

                    {/* Informal vs Elevated */}
                    <div className="space-y-2">
                      <div className="p-3 rounded-xl bg-rose-500/[0.06] border border-rose-500/20 text-xs">
                        <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                          Instead of saying:
                        </span>
                        <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 line-through decoration-rose-500/50">
                          &ldquo;{v.informal}...&rdquo;
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/25 text-xs sm:text-sm">
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">
                          Say this instead:
                        </span>
                        <p className="font-black text-emerald-800 dark:text-emerald-300 mt-0.5">
                          &ldquo;{v.elevated}...&rdquo;
                        </p>
                      </div>
                    </div>

                    {/* In-Context Example */}
                    <div className="text-xs text-slate-600 dark:text-[#B4BFD6] pt-2 border-t border-slate-100 dark:border-[#303C50] space-y-1">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">Interview Example:</span>
                      <p className="italic leading-relaxed">&ldquo;{v.example}&rdquo;</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSpeakText(v.example, 'model')}
                    className="pt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1.5 cursor-pointer self-start"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen to Delivery
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==============================================================
            TAB 4: SPEECH ANALYTICS & LONGITUDINAL LOG
            ============================================================== */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                    Recorded Speech Sessions Log
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6] font-medium">
                    Review your cadence, filler word reduction, and placement readiness over time.
                  </p>
                </div>

                <Badge variant="brand" size="md">
                  {sessions.length} Recorded Sessions
                </Badge>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#303C50]">
                {sessions.map((s) => (
                  <div key={s.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h4 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {s.title}
                      </h4>
                      <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                        <span>{s.date}</span>
                        <span>•</span>
                        <span>{s.durationSeconds}s Spoken</span>
                        <span>•</span>
                        <span>{s.wpm} WPM</span>
                        <span>•</span>
                        <span className={cn(s.fillerCount > 2 ? 'text-amber-500 font-bold' : 'text-emerald-500')}>
                          {s.fillerCount} Fillers
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                          {s.overallScore}%
                        </span>
                        <span className="text-[10px] text-slate-400 block font-semibold">Fluency Score</span>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const matchingPrompt = PRACTICE_PROMPTS.find((p) => p.title === s.title) || PRACTICE_PROMPTS[0];
                          setSelectedPrompt(matchingPrompt);
                          setActiveTab('voice-studio');
                        }}
                        className="rounded-xl text-xs font-bold"
                      >
                        Practice Again
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CommunicationCoachPage;

