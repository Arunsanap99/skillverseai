import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Clock,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RotateCcw,
  Check,
  Send,
  HelpCircle,
  ShieldCheck,
  Award,
  ChevronLeft,
  ChevronRight,
  Percent,
  Play,
  Layers,
  History,
  Target,
  BarChart3,
  BookOpen,
  X,
  Zap,
  Code2,
} from 'lucide-react';
import { aptitudeService } from '../services/aptitudeService';
import { useAptitudeStore } from '../stores/useAptitudeStore';
import { LoadingState } from '../components/common/LoadingState';

export const AptitudeTestPage = () => {
  const { testId } = useParams();
  const navigate = useNavigate();

  const [testData, setTestData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [analysisFilter, setAnalysisFilter] = useState('all'); // 'all' | 'correct' | 'incorrect' | 'unattempted'
  const [attemptsList, setAttemptsList] = useState([]);
  const [showAttemptsModal, setShowAttemptsModal] = useState(false);

  const {
    currentTest,
    currentIndex,
    userAnswers,
    flaggedQuestions,
    timeRemaining,
    isTestActive,
    isSubmitting,
    testResult,
    error,
    startTest,
    selectOption,
    clearOption,
    toggleFlag,
    goToQuestion,
    nextQuestion,
    prevQuestion,
    tickTimer,
    submitTest,
    setTestResult,
    resetTestState,
  } = useAptitudeStore();

  // Load test data by ID
  useEffect(() => {
    async function loadTest() {
      try {
        setLoading(true);
        const data = await aptitudeService.getTestById(testId);
        setTestData(data);
      } catch (err) {
        console.error('Failed to load test:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTest();

    return () => {
      resetTestState();
    };
  }, [testId, resetTestState]);

  // Load previous attempts history
  useEffect(() => {
    async function loadAttempts() {
      if (testId) {
        try {
          const res = await aptitudeService.getTestAttempts(testId);
          if (res?.attempts) {
            setAttemptsList(res.attempts);
          }
        } catch (err) {
          console.warn('Failed to load test attempts history:', err);
        }
      }
    }
    loadAttempts();
  }, [testId, testResult]);

  const handleOpenPreviousAttempt = (attempt) => {
    setAnalysisFilter('all');
    setTestResult(attempt);
    setShowAttemptsModal(false);
  };

  // Countdown timer effect
  useEffect(() => {
    if (!isTestActive) return;

    const timer = setInterval(() => {
      tickTimer();
    }, 1000);

    return () => clearInterval(timer);
  }, [isTestActive, tickTimer]);

  // Auto-submit when time expires (00:00)
  useEffect(() => {
    if (isTestActive && timeRemaining === 0) {
      submitTest();
    }
  }, [isTestActive, timeRemaining, submitTest]);

  const handleStartExam = () => {
    if (testData) {
      startTest(testData);
      setHasStarted(true);
    }
  };

  const handleConfirmSubmit = async () => {
    setShowSubmitModal(false);
    await submitTest();
  };

  const handleRetake = () => {
    if (testData) {
      setAnalysisFilter('all');
      startTest(testData);
      setHasStarted(true);
    }
  };

  // Format MM:SS for 30-minute timer
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  if (loading) {
    return <LoadingState message="Loading assessment questions..." />;
  }

  if (!testData || !testData.questions || testData.questions.length === 0) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Test not found.</p>
        <button
          type="button"
          onClick={() => navigate('/app/placement/aptitude')}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
        >
          Return to Aptitude Hub
        </button>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: PRE-TEST INSTRUCTIONS SCREEN
  // =========================================================================
  if (!hasStarted && !testResult) {
    const totalQCount = testData.totalQuestions || testData.questionCount || testData.questions?.length || 15;
    const totalMarksCount = testData.totalMarks || testData.totalQuestions || totalQCount;
    const durationMins = testData.durationMinutes || 30;

    return (
      <div className="max-w-3xl mx-auto py-6 space-y-6 animate-in fade-in duration-200">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-4">
            <div>
              <span className="text-[11px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
                {testData.categoryName} • {testData.exam ? `${testData.exam} PYQs` : testData.topicName}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1 capitalize">
                {testData.displayTitle || (testData.difficulty ? `${testData.difficulty} Assessment Benchmark` : testData.title)}
              </h1>
            </div>
            <div className="text-right">
              <span className="px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-xs font-mono font-bold border border-indigo-200/70 dark:border-indigo-500/30 block">
                {totalQCount} Questions
              </span>
              <span className="text-[10px] text-slate-400 mt-1 block font-mono">Total Marks: {totalMarksCount}</span>
            </div>
          </div>

          {/* Test Guidelines Checklist */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Exam Guidelines & Rules:</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 dark:text-white">{durationMins}-Minute Countdown Timer</strong>
                  <span className="text-slate-500 dark:text-slate-400">Begins upon starting. Auto-submits when time expires.</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 dark:text-white">Zero Negative Marking</strong>
                  <span className="text-slate-500 dark:text-slate-400">+1 mark per correct answer. 0 for skipped or incorrect.</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] flex items-start gap-2.5">
                <Award className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 dark:text-white">{totalQCount} Assessment Questions (Total Marks: {totalMarksCount})</strong>
                  <span className="text-slate-500 dark:text-slate-400">Questions shown one by one with 4 options (A-D).</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] flex items-start gap-2.5">
                <RotateCcw className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 dark:text-white">Unlimited Retakes</strong>
                  <span className="text-slate-500 dark:text-slate-400">Practice freely. Highest score is recorded.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/25 text-xs text-indigo-900 dark:text-indigo-200 space-y-1">
            <p className="font-semibold">💡 Instructions & Single Final Submission:</p>
            <p className="leading-relaxed">
              Navigate questions using Previous/Next or the question palette. Do not submit per question;
              only one final Submit Test is permitted with confirmation showing answered and unanswered counts.
              Correct answers and detailed step-by-step explanations will be revealed immediately after submission.
            </p>
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => navigate('/app/placement/aptitude')}
              className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-white/[0.1] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] cursor-pointer"
            >
              Back to Aptitude
            </button>
            <button
              type="button"
              onClick={handleStartExam}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs hover:scale-[1.01] active:scale-98 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start {testData.durationMinutes || 30}-Minute Test</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: POST-SUBMISSION RESULTS & DETAILED ANALYSIS SCORECARD
  // =========================================================================
  if (testResult) {
    const isPassed = Boolean(testResult.passed);

    // Normalize questions from either questionResults or detailedBreakdown or testData
    const rawQuestions =
      testResult.questionResults && testResult.questionResults.length > 0
        ? testResult.questionResults
        : testResult.detailedBreakdown && testResult.detailedBreakdown.length > 0
          ? testResult.detailedBreakdown
          : testData?.questions || [];

    const normalizedQuestions = rawQuestions.map((q, idx) => {
      const qId = q.questionId || q.id || `q_${idx + 1}`;
      const uChoice = q.userChoice || q.userAnswer || userAnswers[qId] || null;
      const cChoice = (q.correctChoice || q.correctOption || '').toUpperCase();
      const isCor = Boolean(
        q.isCorrect !== undefined
          ? q.isCorrect
          : uChoice && cChoice && uChoice.toUpperCase() === cChoice
      );
      const isUnatt = Boolean(
        q.isSkipped !== undefined ? q.isSkipped : !uChoice
      );

      return {
        ...q,
        questionId: qId,
        displayIndex: idx + 1,
        questionNumber: idx + 1,
        sourceQuestionNumber: q.questionNumber || q.sourceQuestionNumber || idx + 1,
        question: q.question || `Question ${idx + 1}`,
        options: q.options || {},
        userChoice: uChoice,
        correctChoice: cChoice,
        correctAnswerText:
          q.correctAnswerText || q.correctAnswer || (q.options ? q.options[cChoice] : ''),
        isCorrect: isCor,
        isUnattempted: isUnatt,
        explanation: q.explanation || '',
      };
    });

    const totalQuestions = Number(testResult.totalQuestions) || normalizedQuestions.length || testData?.totalQuestions || 15;
    const totalMarks = Number(testResult.totalMarks) || Number(testData?.totalMarks) || totalQuestions;
    const passingScore = Number(testResult.passingScore) || Number(testData?.passingScore) || Math.ceil(totalMarks * 0.6);
    const passingPercentage = Number(testResult.passingPercentage) || Number(testData?.passingPercentage) || 60;
    const correctCount = Number.isFinite(testResult.correctCount)
      ? testResult.correctCount
      : normalizedQuestions.filter((q) => q.isCorrect).length;
    const incorrectCount = Number.isFinite(testResult.incorrectCount)
      ? testResult.incorrectCount
      : normalizedQuestions.filter((q) => !q.isCorrect && !q.isUnattempted).length;
    const unattemptedCount = Number.isFinite(testResult.unattemptedCount)
      ? testResult.unattemptedCount
      : Number.isFinite(testResult.unansweredCount)
        ? testResult.unansweredCount
        : Number.isFinite(testResult.skippedCount)
          ? testResult.skippedCount
          : Math.max(0, totalQuestions - (correctCount + incorrectCount));

    const attemptedCount = correctCount + incorrectCount;
    const accuracy =
      testResult.accuracy !== undefined
        ? testResult.accuracy
        : attemptedCount > 0
          ? Math.round((correctCount / attemptedCount) * 100)
          : 0;
    const timeSpent = testResult.timeSpentSeconds || 0;
    const minutes = Math.floor(timeSpent / 60);
    const seconds = timeSpent % 60;
    const avgSecondsPerQ = totalQuestions > 0 ? Math.round(timeSpent / totalQuestions) : 0;
    const scorePercentage =
      testResult.percentage !== undefined
        ? testResult.percentage
        : Math.round((correctCount / totalQuestions) * 100);

    // Filter question results
    const filteredQuestions = normalizedQuestions.filter((q) => {
      if (analysisFilter === 'correct') return q.isCorrect;
      if (analysisFilter === 'incorrect') return !q.isCorrect && !q.isUnattempted;
      if (analysisFilter === 'unattempted') return q.isUnattempted;
      return true; // 'all'
    });

    return (
      <div className="max-w-5xl mx-auto py-5 space-y-5 animate-in fade-in duration-200">
        {/* Compact Master Scorecard — Clean, Minimal, No Redundant Information */}
        <div
          className={`rounded-xl border p-4 sm:p-5 bg-white dark:bg-[#111622] shadow-xs transition-all space-y-4 ${isPassed
            ? 'border-emerald-300 dark:border-emerald-500/30'
            : 'border-rose-300 dark:border-rose-500/30'
            }`}
        >
          {/* Header Row: Status, Title, Meta and Compact Score Hero */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3.5 border-b border-slate-200/60 dark:border-[#1C2436]">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium ${isPassed
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                    }`}
                >
                  {isPassed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  <span>{isPassed ? 'Benchmark Cleared' : 'Needs Improvement'}</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-[#8B949E] px-2 py-0.5 rounded bg-slate-50 dark:bg-[#0A0D14] border border-slate-200 dark:border-[#1C2436]">
                  {testData?.companyBadge || testResult?.companyBadge || 'TCS NQT 2026'} • {testData?.categoryBadge || 'Assessment'}
                </span>
              </div>

              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {testData?.title || testResult.title || (testResult.topicName ? `${testResult.topicName} Assessment` : 'Test Assessment')} Results
              </h1>

              <p className="text-xs text-slate-500 dark:text-[#8B949E] font-normal">
                Time Taken: <span className="font-semibold text-slate-700 dark:text-slate-200">{minutes}m {seconds}s</span> • Passing Benchmark: <span className="font-semibold text-slate-700 dark:text-slate-200">{passingScore} / {totalMarks} ({passingPercentage}%)</span> • Zero Negative Marking
              </p>
            </div>

            {/* Compact Score Hero */}
            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A0D14] border border-slate-200 dark:border-[#1C2436] shrink-0 min-w-[140px]">
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-slate-500 dark:text-[#8B949E]">
                Total Score
              </span>
              <div
                className={`text-2xl sm:text-3xl font-bold font-mono tracking-tight my-0.5 ${isPassed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
              >
                {testResult.score} <span className="text-sm font-normal text-slate-400">/ {totalMarks}</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-[#8B949E]">
                {scorePercentage}% Overall
              </span>
            </div>
          </div>

          {/* 4 Essential Metrics: Correct, Incorrect, Unattempted, Accuracy */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Correct */}
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-center space-y-0.5">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Correct</span>
              </div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {correctCount}
              </div>
              <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 block font-mono">
                +{correctCount} Marks
              </span>
            </div>

            {/* Incorrect */}
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-center space-y-0.5">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                <XCircle className="w-3.5 h-3.5" />
                <span>Incorrect</span>
              </div>
              <div className="text-xl font-bold text-rose-600 dark:text-rose-400 font-mono">
                {incorrectCount}
              </div>
              <span className="text-[10px] text-rose-600/80 dark:text-rose-400/80 block font-mono">
                0 Negative
              </span>
            </div>

            {/* Unattempted */}
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-center space-y-0.5">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Unattempted</span>
              </div>
              <div className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono">
                {unattemptedCount}
              </div>
              <span className="text-[10px] text-amber-600/80 dark:text-amber-400/80 block font-mono">
                0 Marks
              </span>
            </div>

            {/* Accuracy */}
            <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-center space-y-0.5">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                <Target className="w-3.5 h-3.5" />
                <span>Accuracy</span>
              </div>
              <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                {accuracy}%
              </div>
              <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80 block font-mono">
                {attemptedCount}/{totalQuestions} Attempted
              </span>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200/60 dark:border-[#1C2436] flex-wrap">
            <button
              type="button"
              onClick={() =>
                navigate(
                  testId?.startsWith('tcs-') ||
                  testId?.startsWith('kody-') ||
                  testId?.startsWith('aress-') ||
                  testId?.startsWith('repeated-') ||
                  testResult?.testId?.startsWith('tcs-') ||
                  testResult?.testId?.startsWith('repeated-')
                    ? '/app/placement/aptitude/most-repeated'
                    : '/app/placement/aptitude'
                )
              }
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1C2436] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#0A0D14] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>
                {testId?.startsWith('tcs-') ||
                testId?.startsWith('kody-') ||
                testId?.startsWith('aress-') ||
                testId?.startsWith('repeated-')
                  ? 'Back to Assessment Tests'
                  : 'Back to Aptitude Hub'}
              </span>
            </button>

            <div className="flex items-center gap-2 flex-wrap">
              {attemptsList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAttemptsModal(true)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1C2436] bg-slate-50 dark:bg-[#0A0D14] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#151B2B] transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <History className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Previous Attempts ({attemptsList.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleRetake}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs hover:scale-[1.01] active:scale-98 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake Test</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* PREVIOUS ATTEMPTS MODAL */}
        {/* ================================================================= */}
        {showAttemptsModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-[#0E1322] max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-3 shrink-0">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Previous Attempts History
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAttemptsModal(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
                {attemptsList.map((att, aIdx) => {
                  const attPassed = Boolean(att.passed);
                  const attScore = att.score || 0;
                  const totalM = att.totalMarks || att.totalQuestions || testResult?.totalMarks || testResult?.totalQuestions || 15;
                  const attPct = att.percentage || Math.round((attScore / totalM) * 100);
                  const dateStr = att.submittedAt
                    ? new Date(att.submittedAt).toLocaleString()
                    : `Attempt #${attemptsList.length - aIdx}`;

                  return (
                    <div
                      key={att.attemptId || aIdx}
                      className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.02] flex items-center justify-between gap-4 hover:border-indigo-500/40 transition-all"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${attPassed
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                              : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20'
                              }`}
                          >
                            {attPassed ? 'Passed' : 'Needs Practice'}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white font-mono">
                            {attScore} / {totalM} ({attPct}%)
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 font-mono">
                          <span>{dateStr}</span>
                          <span>•</span>
                          <span>Accuracy: {att.accuracy || 0}%</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenPreviousAttempt(att)}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0 cursor-pointer shadow-2xs transition-all"
                      >
                        Review Attempt
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* DETAILED QUESTION ANALYSIS & ANSWER REVIEW WITH STRICT RULES */}
        {/* ================================================================= */}
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-3.5">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Detailed Question Analysis & Answer Review</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Review all test questions against the verified answer key. Step-by-step explanations are provided for incorrect and unattempted questions.
              </p>
            </div>

            {/* Segmented Filter Control: All 4 filters on one sleek row */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0A0D14] border border-slate-200/80 dark:border-[#1C2436] gap-1 shrink-0 overflow-x-auto self-start lg:self-auto">
              {[
                { id: 'all', label: `All (${totalQuestions})` },
                { id: 'correct', label: `Correct (${correctCount})` },
                { id: 'incorrect', label: `Incorrect (${incorrectCount})` },
                { id: 'unattempted', label: `Unattempted (${unattemptedCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAnalysisFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${analysisFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow-2xs font-bold'
                    : 'text-slate-600 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/[0.04]'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 bg-white/40 dark:bg-white/[0.01] space-y-3">
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                No questions found under the "{analysisFilter}" filter.
              </p>
              <p className="text-slate-400">
                Switch to another filter above or view all test questions below.
              </p>
              <button
                type="button"
                onClick={() => setAnalysisFilter('all')}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                View All ({totalQuestions}) Questions
              </button>
            </div>
          ) : (
            filteredQuestions.map((item, idx) => {
              const isCorrect = item.isCorrect;
              const isUnattempted = item.isUnattempted || !item.userChoice;

              return (
                <div
                  key={item.questionId || idx}
                  className={`rounded-2xl border p-5 sm:p-6 shadow-xs space-y-4 bg-white dark:bg-[#111622] transition-all ${isCorrect
                    ? 'border-slate-200 dark:border-[#1C2436]'
                    : isUnattempted
                      ? 'border-amber-300/80 dark:border-amber-500/30'
                      : 'border-rose-300/80 dark:border-rose-500/30'
                    }`}
                >
                  {/* Question Header & Status Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
                          Question {String(item.displayIndex || idx + 1).padStart(2, '0')} of {totalQuestions}
                        </span>
                        {item.topic && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-white/[0.06]">
                            {item.topic}
                          </span>
                        )}
                        {item.difficulty && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded text-slate-400 dark:text-slate-500">
                            {item.difficulty}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
                        {item.question}
                      </h3>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${isCorrect
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                        : isUnattempted
                          ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                          : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25'
                        }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Correct (+1 Mark)</span>
                        </>
                      ) : isUnattempted ? (
                        <>
                          <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
                          <span>Not Attempted (0 Marks)</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5 text-rose-500" />
                          <span>Incorrect (0 Marks)</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Review Only Banner if question has ambiguous premises */}
                  {(item.isExcludedFromScoring || item.needs_review) && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                      <div>
                        <strong className="font-semibold">Review Only Question:</strong> Excluded from score calculation due to ambiguous source premises.
                      </div>
                    </div>
                  )}

                  {/* Coding Problem Review vs Multiple-Choice Options Grid */}
                  {item.isCoding ? (
                    <div className="space-y-3 pt-1">
                      {/* Examples */}
                      {item.examples && item.examples.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400">
                            Sample Test Cases:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {item.examples.map((ex, exIdx) => (
                              <div
                                key={exIdx}
                                className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.06] text-xs font-mono space-y-1"
                              >
                                <div>
                                  <strong className="text-indigo-600 dark:text-indigo-400">Input:</strong> {ex.input}
                                </div>
                                <div>
                                  <strong className="text-emerald-600 dark:text-emerald-400">Output:</strong> {ex.output}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Verified Solution Code */}
                      {item.solution_code && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-xs font-mono flex-wrap gap-2">
                            <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <Code2 className="w-3.5 h-3.5 text-indigo-500" />
                              Verified Reference Solution ({item.programming_language || 'Python'}):
                            </span>
                            <div className="flex items-center gap-2">
                              {item.time_complexity && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20">
                                  Time: {item.time_complexity}
                                </span>
                              )}
                              {item.space_complexity && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20">
                                  Space: {item.space_complexity}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-800 bg-[#0A0E17] text-slate-100 p-3.5 font-mono text-xs overflow-x-auto leading-relaxed shadow-xs">
                            <pre><code>{item.solution_code}</code></pre>
                          </div>
                        </div>
                      )}

                      {/* Step-by-Step Explanation */}
                      {item.explanation && (
                        <div className="p-4 rounded-xl bg-indigo-50/40 dark:bg-indigo-500/5 border border-indigo-200/70 dark:border-indigo-500/20 text-xs space-y-1.5 animate-in fade-in duration-150">
                          <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5 text-xs">
                            <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                            Algorithmic Approach & Logic:
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-normal whitespace-pre-line">
                            {item.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* 4 Options Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {['A', 'B', 'C', 'D'].map((key) => {
                          const optText = item.options?.[key];
                          if (!optText) return null;
                          const isUserChoice = item.userChoice === key;
                          const isCorrectChoice = item.correctChoice === key;

                          let optClass =
                            'border-slate-200/90 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.02] text-slate-700 dark:text-slate-300';
                          let badgeBg = 'bg-slate-200 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300';

                          if (isCorrectChoice) {
                            optClass =
                              'border-emerald-500/80 dark:border-emerald-500/60 bg-emerald-50/80 dark:bg-emerald-500/10 text-emerald-950 dark:text-emerald-200 shadow-2xs font-medium';
                            badgeBg = 'bg-emerald-500 text-white';
                          } else if (isUserChoice && !isCorrect) {
                            optClass =
                              'border-rose-400/80 dark:border-rose-500/60 bg-rose-50/80 dark:bg-rose-500/10 text-rose-950 dark:text-rose-200 shadow-2xs font-medium';
                            badgeBg = 'bg-rose-500 text-white';
                          }

                          return (
                            <div
                              key={key}
                              className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 transition-all ${optClass}`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[10px] shrink-0 font-mono ${badgeBg}`}
                                >
                                  {key}
                                </span>
                                <span className="leading-snug break-words font-medium">{optText}</span>
                              </div>

                              {isCorrectChoice && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                                  <Check className="w-3 h-3" />
                                  <span>{isUserChoice ? 'Correct Choice' : 'Correct Answer'}</span>
                                </span>
                              )}
                              {isUserChoice && !isCorrectChoice && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 shrink-0">
                                  <X className="w-3 h-3" />
                                  <span>Your Choice</span>
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Unattempted question notification if user didn't select any option */}
                      {isUnattempted && (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 font-medium">
                          <HelpCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>Question skipped. Correct answer is <strong>Option {item.correctChoice}: {item.correctAnswerText || item.options?.[item.correctChoice] || ''}</strong></span>
                        </div>
                      )}

                      {/* Detailed Step-by-Step Explanation Banner */}
                      {/* STRICT USER RULE: For correct answers, do NOT show any explanation. Only show for incorrect and unattempted! */}
                      {!isCorrect && item.explanation && (
                        <div className="p-3.5 sm:p-4 rounded-xl bg-indigo-50/40 dark:bg-indigo-500/5 border border-indigo-200/70 dark:border-indigo-500/20 text-xs space-y-1.5 animate-in fade-in duration-150">
                          <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5 text-xs">
                            <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                            Step-by-Step Explanation & Method:
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-normal whitespace-pre-line pl-5 border-l-2 border-indigo-300 dark:border-indigo-500/40">
                            {item.explanation}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: LIVE ACTIVE TEST SESSION SCREEN (ONE QUESTION AT A TIME)
  // =========================================================================
  const currentQ = testData.questions[currentIndex] || testData.questions[0];
  const qId = currentQ.id;
  const selectedOption = userAnswers[qId] || null;
  const isFlagged = flaggedQuestions.includes(qId);
  const totalQuestions = testData.questions.length;
  const answeredCount = Object.keys(userAnswers).length;
  const unansweredCount = totalQuestions - answeredCount;

  return (
    <div className="max-w-6xl mx-auto py-4 space-y-4 animate-in fade-in duration-150">
      {/* Top Test Navigation Strip with Live 30-Minute Timer */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-4 sm:p-5 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Are you sure you want to exit? Your progress in this test will be lost.')) {
                resetTestState();
                navigate('/app/placement/aptitude');
              }
            }}
            className="p-2 rounded-xl border border-slate-200/80 dark:border-white/[0.1] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            title="Exit Test"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {testData.displayTitle || `${testData.topicName} — ${testData.difficulty} Test`}
            </h1>
            <span className="text-[11px] text-slate-400 capitalize block truncate font-mono">
              {testData.categoryName} • {totalQuestions} Questions · Total Marks: {testData.totalMarks || totalQuestions}
            </span>
          </div>
        </div>

        {/* Live 30-Minute Timer Widget */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono font-bold text-xs shadow-2xs ${timeRemaining <= 180
              ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 animate-pulse'
              : 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/25 text-indigo-700 dark:text-indigo-300'
              }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTime(timeRemaining)}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Submit Test</span>
          </button>
        </div>
      </div>

      {/* Main Test Grid: Left Question Card + Right Question Navigator Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Single Question Card with 4 Options and Prev/Next */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-6 shadow-xs space-y-6 min-h-[420px] flex flex-col justify-between">
            <div className="space-y-4">
              {/* Question Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.05] pb-3">
                <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  Question {currentIndex + 1} of {totalQuestions}
                </span>

                <button
                  type="button"
                  onClick={() => toggleFlag(qId)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${isFlagged
                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                  <span>{isFlagged ? 'Marked for Review' : 'Mark for Review'}</span>
                </button>
              </div>

              {/* Question Text */}
              <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed pt-1">
                {currentQ.question}
              </h2>

              {/* Coding Problem UI or 4 Interactive Multiple-Choice Options */}
              {currentQ.isCoding ? (
                <div className="space-y-4 pt-2">
                  {currentQ.examples && currentQ.examples.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-mono font-bold uppercase text-slate-500 dark:text-slate-400">
                        Sample Test Cases:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {currentQ.examples.map((ex, exIdx) => (
                          <div
                            key={exIdx}
                            className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.06] font-mono text-xs space-y-1.5"
                          >
                            <div>
                              <strong className="text-indigo-600 dark:text-indigo-400">Input:</strong> {ex.input}
                            </div>
                            <div>
                              <strong className="text-emerald-600 dark:text-emerald-400">Output:</strong> {ex.output}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/25 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono flex-wrap gap-2">
                      <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                        <Code2 className="w-4 h-4 text-indigo-500" />
                        Practical Coding Problem ({currentQ.programming_language || 'Python'})
                      </span>
                      {currentQ.time_complexity && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          Target: {currentQ.time_complexity}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                      Formulate your optimal logic and test against edge cases. Upon submission, verified executable solution code with time and space complexity will be provided.
                    </p>
                    <button
                      type="button"
                      onClick={() => selectOption(qId, 'SOLVED')}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all ${selectedOption === 'SOLVED'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                        }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{selectedOption === 'SOLVED' ? 'Marked as Completed' : 'Mark as Completed'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 pt-2">
                  {['A', 'B', 'C', 'D'].map((key) => {
                    const optText = currentQ.options?.[key];
                    const isSelected = selectedOption === key;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectOption(qId, key)}
                        className={`w-full p-3.5 rounded-xl border text-left text-xs transition-all flex items-center justify-between cursor-pointer group ${isSelected
                          ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-950 dark:text-indigo-200 shadow-2xs'
                          : 'border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.05]'
                          }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${isSelected
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'bg-white dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                              }`}
                          >
                            {key}
                          </span>
                          <span className="font-medium truncate">{optText}</span>
                        </div>

                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Actions Row: Previous, Next, Clear Selection */}
            <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => clearOption(qId)}
                disabled={!selectedOption}
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                Clear Selection
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prevQuestion}
                  disabled={currentIndex === 0}
                  className="px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-white/[0.04] flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={nextQuestion}
                  disabled={currentIndex === totalQuestions - 1}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Question Navigator Palette */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-3">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Question Navigator
              </span>
              <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                {answeredCount} / {totalQuestions} Answered
              </span>
            </div>

            {/* 15 Question Buttons Palette */}
            <div className="grid grid-cols-5 gap-2">
              {testData.questions.map((q, idx) => {
                const isCur = currentIndex === idx;
                const isAns = Boolean(userAnswers[q.id]);
                const isFlg = flaggedQuestions.includes(q.id);

                let btnClass =
                  'bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/[0.08]';

                if (isCur) {
                  btnClass =
                    'bg-indigo-600 text-white font-bold border-indigo-600 ring-2 ring-indigo-500/30';
                } else if (isFlg) {
                  btnClass =
                    'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/40 font-bold';
                } else if (isAns) {
                  btnClass =
                    'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/60 dark:border-emerald-500/30 font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    className={`h-9 rounded-xl border text-xs font-mono transition-all flex items-center justify-center cursor-pointer shadow-2xs ${btnClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="pt-3 border-t border-slate-100 dark:border-white/[0.05] grid grid-cols-2 gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-emerald-500 shrink-0" />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-amber-400 shrink-0" />
                <span>Marked</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-indigo-600 shrink-0" />
                <span>Current</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-slate-200 dark:bg-white/10 shrink-0" />
                <span>Unanswered</span>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Assessment</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUBMIT CONFIRMATION MODAL (SHOWS ANSWERED & UNANSWERED COUNTS) */}
      {/* ===================================================================== */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0C101A] p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Ready to submit your test?
            </h3>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Answered Questions:</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                  {answeredCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Unanswered Questions:</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-sm">
                  {unansweredCount}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-white/[0.06]">
                <span className="text-slate-600 dark:text-slate-400">Total Fixed Questions:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                  {totalQuestions}
                </span>
              </div>
            </div>

            {unansweredCount > 0 && (
              <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                ⚠️ You have {unansweredCount} unanswered questions that will be recorded as unattempted (0 marks).
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] cursor-pointer"
              >
                Resume Test
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmSubmit}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Evaluating...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AptitudeTestPage;
