import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Star,
  Send,
  RotateCcw,
  Copy,
  Check,
  Award,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Lightbulb,
  FileText,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  CheckCircle2,
  MinusCircle,
  XCircle,
  SkipForward,
  ChevronsUpDown,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { getDb, auth } from '../../services/firebase';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);

const formatInlineText = (text) => {
  if (!text) return '';
  const tokens = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.08] font-mono text-xs text-slate-900 dark:text-[#F4F6FC] border border-[#DCE3EE] dark:border-[#303C50]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    return tok;
  });
};

const CodeSnippetBlock = ({ code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (_) {}
  };

  return (
    <div className="relative group my-3">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Code copied' : 'Copy code snippet'}
        className="print:hidden absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-[11px] font-medium text-[#64748B] dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white shadow-2xs transition-colors cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" aria-hidden="true" />
            <span>Copy</span>
          </>
        )}
      </button>
      <pre className="bg-[#F5F7FB] dark:bg-[#0E1422] border border-[#DCE3EE] dark:border-[#303C50] text-slate-900 dark:text-[#F4F6FC] rounded-xl p-4 pr-20 font-mono text-xs overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const FormattedDetailedAnswer = ({ content, codeSnippet }) => {
  if (!content && !codeSnippet) {
    return <p className="text-slate-500 dark:text-[#B4BFD6] italic text-sm">Reference explanation not available for this prompt.</p>;
  }

  const rawText = String(content || '').trim();
  const parts = rawText ? rawText.split(/(```[\s\S]*?```)/g) : [];

  return (
    <div className="space-y-3 text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-normal">
      {parts.map((part, index) => {
        if (!part.trim()) return null;
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).split('\n');
          const firstLine = lines[0].trim();
          const hasLang = firstLine && !firstLine.includes(' ') && !firstLine.includes(';');
          const codeBody = (hasLang ? lines.slice(1).join('\n') : lines.join('\n')).trim();
          return <CodeSnippetBlock key={index} code={codeBody} />;
        }

        const paragraphs = part.split(/\n\s*\n/);
        return (
          <div key={index} className="space-y-2.5">
            {paragraphs.map((p, pIdx) => {
              const lines = p.split('\n').filter((l) => l.trim().length > 0);
              const isNumberedList = lines.length > 0 && lines.every((l) => /^\s*\d+\.\s+/.test(l));
              const isBulletList = lines.some((l) => /^\s*[*\-•]\s+/.test(l));

              if (isNumberedList) {
                return (
                  <ol key={pIdx} className="space-y-1.5 pl-5 list-decimal marker:text-slate-500 dark:marker:text-slate-400 marker:font-medium">
                    {lines.map((line, lIdx) => (
                      <li key={lIdx} className="pl-1">{formatInlineText(line.replace(/^\s*\d+\.\s+/, '').trim())}</li>
                    ))}
                  </ol>
                );
              }
              if (isBulletList) {
                return (
                  <ul key={pIdx} className="space-y-1.5 pl-5 list-disc marker:text-slate-400 dark:marker:text-slate-500">
                    {lines.map((line, lIdx) => (
                      <li key={lIdx} className="pl-1">{formatInlineText(line.replace(/^\s*[*\-•]\s+/, '').trim())}</li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={pIdx} className="whitespace-pre-line">
                  {formatInlineText(p.trim())}
                </p>
              );
            })}
          </div>
        );
      })}
      {codeSnippet && !rawText.includes(codeSnippet) && <CodeSnippetBlock code={codeSnippet} />}
    </div>
  );
};

const EVAL_STATUS_META = {
  correct: {
    label: 'Correct',
    cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    icon: CheckCircle2,
  },
  partial: {
    label: 'Partial',
    cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    icon: MinusCircle,
  },
  incorrect: {
    label: 'Incorrect',
    cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
    icon: XCircle,
  },
  skipped: {
    label: 'Skipped',
    cls: 'bg-slate-500/10 text-slate-600 dark:text-[#B4BFD6] border-slate-500/25',
    icon: SkipForward,
  },
};

const normalizeEvalStatus = (item) => {
  const raw = String(item?.status || item?.verdict || '').toLowerCase();
  if (raw.includes('skip') || (!item?.candidateAnswer && !item?.codeAnswer)) return 'skipped';
  if (raw.includes('correct') && !raw.includes('in')) return 'correct';
  if (raw.includes('partial')) return 'partial';
  if (raw.includes('incorrect') || raw.includes('wrong')) return 'incorrect';

  const score = Number(item?.score);
  if (!Number.isNaN(score)) {
    if (score >= 75) return 'correct';
    if (score >= 40) return 'partial';
    return 'incorrect';
  }
  return item?.candidateAnswer ? 'partial' : 'skipped';
};

export const InterviewReportView = () => {
  const { activeReport, activeSession, setStage, retakeInterview } = useInterviewStore();

  const [databaseAnswers, setDatabaseAnswers] = useState({});
  const [isLoadingAnswers, setIsLoadingAnswers] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedMap, setExpandedMap] = useState({ 0: true });

  const sessionId = activeReport?.interviewId || activeSession?.interviewId || '';
  const feedbackStorageKey = sessionId ? `skillverse_feedback_${sessionId}` : '';

  const [feedbackSkipped, setFeedbackSkipped] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(() => {
    if (!feedbackStorageKey) return false;
    try {
      return localStorage.getItem(feedbackStorageKey) === 'submitted';
    } catch {
      return false;
    }
  });
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackRatings, setFeedbackRatings] = useState({
    overall: 0,
    experience: 0,
    interviewerVoice: 0,
    avatarRealism: 0,
    questionRelevance: 0,
  });
  const [feedbackComment, setFeedbackComment] = useState('');
  const [consentFeatured, setConsentFeatured] = useState(false);

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (feedbackSubmitted || feedbackSubmitting) return;
    if (feedbackRatings.overall < 1) {
      setFeedbackError('Please select an overall 1–5 star rating before submitting.');
      return;
    }
    setFeedbackError('');
    setFeedbackSubmitting(true);
    try {
      const uid = auth?.currentUser?.uid || 'guest';
      const [db, { collection, addDoc, serverTimestamp }] = await loadFs();
      if (db) {
        await addDoc(collection(db, 'interviewFeedback'), {
          sessionId: sessionId || `session_${Date.now()}`,
          userId: uid,
          ratings: feedbackRatings,
          rating: feedbackRatings.overall,
          comment: feedbackComment.trim().slice(0, 1000),
          consentFeatured: Boolean(consentFeatured),
          role: config.roleTitle || config.role || 'Technical',
          createdAt: serverTimestamp(),
          timestamp: new Date().toISOString(),
        });
      }
      if (feedbackStorageKey) {
        try {
          localStorage.setItem(feedbackStorageKey, 'submitted');
        } catch { }
      }
      setFeedbackSubmitted(true);
    } catch (err) {
      setFeedbackError(err?.message || 'Unable to save feedback right now. Please try again.');
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const config = activeReport?.config || activeSession?.config || {};

  // Build ordered question list from activeReport / activeSession
  const questionsAsked = useMemo(() => {
    const rawQuestions =
      (Array.isArray(activeReport?.questionEvaluations) && activeReport.questionEvaluations.length > 0 && activeReport.questionEvaluations) ||
      (Array.isArray(activeReport?.questions) && activeReport.questions.length > 0 && activeReport.questions) ||
      (Array.isArray(activeSession?.questions) && activeSession.questions.length > 0 && activeSession.questions) ||
      [];

    const transcripts = activeReport?.transcripts || [];

    return rawQuestions.map((q, idx) => {
      const qId = q.questionId || q.id || `q_${idx}`;
      const match = transcripts.find(
        (t) => (t.questionId && t.questionId === qId) || (t.question && t.question === (q.question || q.title))
      );
      const candidateAnswer = q.candidateAnswer || match?.candidateAnswer || '';
      const codeAnswer = q.codeAnswer || match?.codeAnswer || '';
      const evalStatus = normalizeEvalStatus({ ...q, candidateAnswer, codeAnswer });
      const score = typeof q.score === 'number' && Number.isFinite(q.score) ? q.score : null;

      return {
        index: idx,
        questionId: qId,
        questionText: q.question || q.title || `Question ${idx + 1}`,
        topic: q.topic || q.category || config.roleTitle || 'General',
        difficulty: q.difficulty || config.difficulty || 'Basic',
        candidateAnswer,
        codeAnswer,
        evalStatus,
        score,
        feedback: q.feedback || q.evaluationFeedback || '',
        inlineDetailedAnswer: q.detailedAnswer || q.expectedAnswer || q.detailedExplanation || q.modelAnswer || null,
        inlineCodeSnippet: q.codeSnippet || q.codingSnippet || null,
      };
    });
  }, [activeReport, activeSession, config.roleTitle, config.difficulty]);

  // Fetch complete reference answers from Firebase interviewQuestions by original questionId
  useEffect(() => {
    let isMounted = true;
    const fetchDetailedAnswers = async () => {
      if (questionsAsked.length === 0) return;
      const [db, { doc, getDoc, collection, getDocs, query, where }] = await loadFs();
      if (!db) return;
      setIsLoadingAnswers(true);
      setDbError(null);
      const answersMap = {};
      let hadError = false;

      await Promise.all(
        questionsAsked.map(async (item) => {
          const qId = item.questionId;
          if (!qId) return;
          try {
            const docSnap = await getDoc(doc(db, 'interviewQuestions', String(qId)));
            if (docSnap.exists()) {
              const d = docSnap.data();
              answersMap[qId] = {
                detailedAnswer: d.detailedAnswer || d.detailedExplanation || d.expectedAnswer || d.answer || null,
                codeSnippet: d.codeSnippet || d.codingSnippet || d.codeStarter || null,
              };
              return;
            }
            const qSnap = await getDocs(query(collection(db, 'interviewQuestions'), where('questionId', '==', qId)));
            if (!qSnap.empty) {
              const d = qSnap.docs[0].data();
              answersMap[qId] = {
                detailedAnswer: d.detailedAnswer || d.detailedExplanation || d.expectedAnswer || d.answer || null,
                codeSnippet: d.codeSnippet || d.codingSnippet || d.codeStarter || null,
              };
            }
          } catch (_) {
            hadError = true;
          }
        })
      );

      if (isMounted) {
        setDatabaseAnswers(answersMap);
        if (hadError) {
          setDbError('Some reference explanations could not be loaded from Firebase. Session records remain visible.');
        }
        setIsLoadingAnswers(false);
      }
    };

    fetchDetailedAnswers();
    return () => { isMounted = false; };
  }, [questionsAsked]);

  // Real summary metrics
  const stats = useMemo(() => {
    const total = questionsAsked.length;
    const correct = questionsAsked.filter((q) => q.evalStatus === 'correct').length;
    const partial = questionsAsked.filter((q) => q.evalStatus === 'partial').length;
    const incorrect = questionsAsked.filter((q) => q.evalStatus === 'incorrect').length;
    const skipped = questionsAsked.filter((q) => q.evalStatus === 'skipped').length;
    const scoredQuestions = questionsAsked.filter((q) => typeof q.score === 'number');
    const avgScore = typeof activeReport?.overallScore === 'number' && Number.isFinite(activeReport.overallScore)
      ? Math.round(activeReport.overallScore)
      : scoredQuestions.length > 0
        ? Math.round(scoredQuestions.reduce((s, q) => s + q.score, 0) / scoredQuestions.length)
        : null;

    return { total, correct, partial, incorrect, skipped, overallScore: avgScore };
  }, [questionsAsked, activeReport?.overallScore]);

  // Competency breakdown (from report or grouped by actual question topics)
  const competencies = useMemo(() => {
    if (Array.isArray(activeReport?.competencyBreakdown) && activeReport.competencyBreakdown.length > 0) {
      return activeReport.competencyBreakdown;
    }
    const topicGroups = new Map();
    questionsAsked.forEach((q) => {
      if (typeof q.score !== 'number') return;
      const key = q.topic || 'Core Concepts';
      if (!topicGroups.has(key)) topicGroups.set(key, []);
      topicGroups.get(key).push(q.score);
    });
    return Array.from(topicGroups.entries()).slice(0, 6).map(([name, scores]) => ({
      name,
      score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    }));
  }, [activeReport?.competencyBreakdown, questionsAsked]);

  const strengths = useMemo(() => {
    if (Array.isArray(activeReport?.strengths) && activeReport.strengths.length > 0) {
      return activeReport.strengths;
    }
    return questionsAsked
      .filter((q) => q.evalStatus === 'correct')
      .slice(0, 3)
      .map((q) => `Strong response on ${q.topic}`);
  }, [activeReport?.strengths, questionsAsked]);

  const improvements = useMemo(() => {
    if (Array.isArray(activeReport?.improvements) && activeReport.improvements.length > 0) {
      return activeReport.improvements;
    }
    return questionsAsked
      .filter((q) => q.evalStatus === 'incorrect' || q.evalStatus === 'skipped' || q.evalStatus === 'partial')
      .slice(0, 3)
      .map((q) => `Review ${q.topic} — ${q.evalStatus === 'skipped' ? 'question was skipped' : 'expand on core concepts and trade-offs'}`);
  }, [activeReport?.improvements, questionsAsked]);

  const filteredQuestions = useMemo(() => {
    if (filterStatus === 'all') return questionsAsked;
    return questionsAsked.filter((q) => q.evalStatus === filterStatus);
  }, [questionsAsked, filterStatus]);

  const allExpanded = filteredQuestions.length > 0 && filteredQuestions.every((q) => expandedMap[q.index]);

  const handleToggleExpandAll = () => {
    const nextVal = !allExpanded;
    const nextMap = { ...expandedMap };
    filteredQuestions.forEach((q) => { nextMap[q.index] = nextVal; });
    setExpandedMap(nextMap);
  };

  if (!activeReport && !activeSession) {
    return (
      <div className="min-h-[calc(100vh-5rem)] bg-slate-100/90 dark:bg-[#0E1422] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-[#1B2436] flex items-center justify-center mx-auto text-slate-500 dark:text-[#B4BFD6]">
            <AlertCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">No Interview Report Available</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6]">
              Complete an interview session or open a past session from the dashboard to review your scorecard.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  const modeLabel =
    config.interviewType === 'HR' ? 'HR & Behavioral' :
    config.track === 'core' ? 'Core Subject' :
    config.track === 'skill' ? 'Skill-Based' :
    config.track === 'resume' ? 'Resume-Based' : 'Role-Based';

  const focusTitle =
    config.interviewType === 'HR' ? 'HR & Behavioral Assessment' :
    config.track === 'core' ? (config.selectedCoreSubjects?.[0]?.toUpperCase() || 'Core CS') :
    config.track === 'resume' ? (config.resumeFileName || 'Resume-Based') :
    config.track === 'skill' ? ((config.selectedTechnologies || []).slice(0, 3).join(', ') || 'Skill-Based') :
    (config.roleTitle || config.role || 'Software Developer');

  const durationSeconds = activeReport?.durationSeconds || (activeReport?.durationMinutes || config.duration || 30) * 60;
  const timeTakenLabel = `${Math.floor(durationSeconds / 60)}m ${durationSeconds % 60}s`;

  const hasVerifiedScore = typeof stats.overallScore === 'number' && Number.isFinite(stats.overallScore);
  const performanceBadge =
    !hasVerifiedScore
      ? {
          label: activeReport?.evaluationStatus === 'no-answers' ? 'Not Scored (No Answers)' : 'Evaluation Unavailable',
          cls: 'bg-slate-500/10 text-slate-600 dark:text-[#B4BFD6] border-slate-500/25',
        }
      : stats.overallScore >= 80
        ? { label: 'Strong Performance', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25' }
        : stats.overallScore >= 55
          ? { label: 'Solid Progress', cls: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25' }
          : { label: 'Needs Practice', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25' };

  const circleRadius = 46;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = hasVerifiedScore
    ? circleCircumference - (Math.min(100, Math.max(0, stats.overallScore)) / 100) * circleCircumference
    : circleCircumference;

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-slate-100/90 dark:bg-[#0E1422] py-7 sm:py-9 px-4 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="max-w-[1280px] mx-auto space-y-7">

        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => retakeInterview(config)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retake Interview</span>
            </button>
          </div>
        </div>

        {/* ── 1. UNIFIED OVERALL SCORECARD ── */}
        <section
          aria-label="Overall Scorecard"
          className="rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 sm:p-7 space-y-6 shadow-xs"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              {/* Animated Circular Score Ring */}
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 108 108" aria-hidden="true">
                  <circle
                    cx="54"
                    cy="54"
                    r={circleRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-slate-100 dark:text-[#F8FAFC]/[0.07]"
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={circleRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circleCircumference}
                    strokeDashoffset={strokeDashoffset}
                    className="text-indigo-600 dark:text-indigo-400 transition-[stroke-dashoffset] duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {hasVerifiedScore ? stats.overallScore : '—'}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {hasVerifiedScore ? '/ 100' : 'No score'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    <Award className="w-4 h-4" aria-hidden="true" />
                    <span>{modeLabel}</span>
                  </span>
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${performanceBadge.cls}`}>
                    {performanceBadge.label}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  {focusTitle}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-[#B4BFD6]">
                  <span>Difficulty: <strong className="text-slate-800 dark:text-slate-200">{config.difficulty || 'Basic'}</strong></span>
                  <span>Language: <strong className="text-slate-800 dark:text-slate-200">{config.language || 'English'}</strong></span>
                  <span>
                    Date:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {activeReport?.completedAt
                        ? new Date(activeReport.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : 'Today'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Six Compact Horizontal Metrics (64–76px height) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total', value: stats.total, Icon: BarChart3, color: 'text-slate-700 dark:text-slate-200' },
              { label: 'Correct', value: stats.correct, Icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Partial', value: stats.partial, Icon: MinusCircle, color: 'text-amber-600 dark:text-amber-400' },
              { label: 'Incorrect', value: stats.incorrect, Icon: XCircle, color: 'text-rose-600 dark:text-rose-400' },
              { label: 'Skipped', value: stats.skipped, Icon: SkipForward, color: 'text-slate-500 dark:text-[#B4BFD6]' },
              { label: 'Time Taken', value: timeTakenLabel, Icon: Clock, color: 'text-indigo-600 dark:text-indigo-400' },
            ].map(({ label, value, Icon, color }) => (
              <div
                key={label}
                className="h-[68px] px-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/80 dark:bg-[#1B2436] flex items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[#B4BFD6] block">{label}</span>
                  <span className={`text-base font-bold tabular-nums ${color}`}>{value}</span>
                </div>
                <Icon className={`w-[18px] h-[18px] shrink-0 ${color}`} aria-hidden="true" />
              </div>
            ))}
          </div>

          {/* Slim Segmented Answer Distribution Bar */}
          {stats.total > 0 && (
            <div className="space-y-1.5">
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#1B2436] overflow-hidden flex">
                {stats.correct > 0 && (
                  <div className="bg-emerald-500 h-full" style={{ width: `${(stats.correct / stats.total) * 100}%` }} title={`Correct: ${stats.correct}`} />
                )}
                {stats.partial > 0 && (
                  <div className="bg-amber-500 h-full" style={{ width: `${(stats.partial / stats.total) * 100}%` }} title={`Partial: ${stats.partial}`} />
                )}
                {stats.incorrect > 0 && (
                  <div className="bg-rose-500 h-full" style={{ width: `${(stats.incorrect / stats.total) * 100}%` }} title={`Incorrect: ${stats.incorrect}`} />
                )}
                {stats.skipped > 0 && (
                  <div className="bg-slate-400 h-full" style={{ width: `${(stats.skipped / stats.total) * 100}%` }} title={`Skipped: ${stats.skipped}`} />
                )}
              </div>
            </div>
          )}
        </section>

        {/* ── 2. 60:40 PERFORMANCE BREAKDOWN & PERSONALIZED INSIGHTS ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 60% (7 cols): Performance Breakdown */}
          <section
            aria-label="Performance Breakdown"
            className="lg:col-span-7 rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]">
              <TrendingUp className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" style={{ width: '18px', height: '18px' }} aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Performance Breakdown</h2>
            </div>

            {competencies.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">No competency breakdown recorded for this session.</p>
            ) : (
              <div className="space-y-3.5">
                {competencies.map((comp) => (
                  <div key={comp.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{comp.name}</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{comp.score}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#1B2436] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-[width] duration-500 ease-out"
                        style={{ width: `${Math.min(100, Math.max(0, comp.score))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right 40% (5 cols): Personalized Insights */}
          <section
            aria-label="Personalized Insights"
            className="lg:col-span-5 rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 space-y-5 shadow-xs"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-4.5 h-4.5" style={{ width: '18px', height: '18px' }} aria-hidden="true" />
                <span>Key Strengths</span>
              </div>
              {strengths.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Answer more questions to highlight strengths.</p>
              ) : (
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-[#A8B5CA] list-disc pl-4">
                  {strengths.map((s, idx) => <li key={idx}>{s}</li>)}
                </ul>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200/75 dark:border-[#303C50] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
                <Lightbulb className="w-4.5 h-4.5" style={{ width: '18px', height: '18px' }} aria-hidden="true" />
                <span>Focus & Recommendations</span>
              </div>
              {improvements.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Great coverage across all prompted questions.</p>
              ) : (
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-[#A8B5CA] list-disc pl-4">
                  {improvements.map((imp, idx) => <li key={idx}>{imp}</li>)}
                </ul>
              )}
            </div>
          </section>
        </div>

        {/* ── 3. DETAILED ANSWER REVIEW ── */}
        <section aria-label="Detailed Answer Review" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Detailed Answer Review
              </h2>
              {isLoadingAnswers && <Loader2 className="w-4 h-4 animate-spin text-indigo-500" aria-hidden="true" />}
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              {['all', 'correct', 'partial', 'incorrect', 'skipped'].map((status) => {
                const active = filterStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setFilterStatus(status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize cursor-pointer transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] hover:border-indigo-400'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleToggleExpandAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
            </div>
          </div>

          {dbError && (
            <div role="status" className="p-3 rounded-xl border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300">
              {dbError}
            </div>
          )}

          {filteredQuestions.length === 0 ? (
            <div className="rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-8 text-center text-xs text-slate-500 dark:text-[#B4BFD6]">
              No questions match the selected filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredQuestions.map((q) => {
                const isExpanded = Boolean(expandedMap[q.index]);
                const statusMeta = EVAL_STATUS_META[q.evalStatus] || EVAL_STATUS_META.partial;
                const StatusIcon = statusMeta.icon;
                const dbEntry = databaseAnswers[q.questionId] || {};
                const fullExplanation = dbEntry.detailedAnswer || q.inlineDetailedAnswer;
                const fullCode = dbEntry.codeSnippet || q.inlineCodeSnippet;

                return (
                  <article
                    key={q.questionId || q.index}
                    className="rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] overflow-hidden shadow-xs transition-[border-color] duration-200 hover:border-slate-300 dark:hover:border-white/[0.15]"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedMap((m) => ({ ...m, [q.index]: !m[q.index] }))}
                      className="w-full p-5 text-left flex items-start justify-between gap-4 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#1B2436] text-slate-800 dark:text-slate-200 tabular-nums">
                            Question {q.index + 1}
                          </span>
                          <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA]">
                            {q.topic}
                          </span>
                          <span className="text-xs font-medium text-slate-500 dark:text-[#B4BFD6]">
                            {q.difficulty}
                          </span>
                          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusMeta.cls}`}>
                            <StatusIcon className="w-3 h-3" aria-hidden="true" />
                            <span>{statusMeta.label}</span>
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                          {q.questionText}
                        </h3>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {q.score}/100
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-5 pb-6 pt-2 border-t border-slate-100 dark:border-[#303C50] space-y-5">
                        {/* Candidate Answer */}
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-[#A8B5CA] block">
                            Your Submitted Answer
                          </span>
                          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                            {q.candidateAnswer || 'No verbal/written response recorded.'}
                          </div>
                          {q.codeAnswer && <CodeSnippetBlock code={q.codeAnswer} />}
                        </div>

                        {/* Personalized Feedback */}
                        {q.feedback && (
                          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 space-y-1">
                            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Evaluation Feedback</span>
                            </span>
                            <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                              {q.feedback}
                            </p>
                          </div>
                        )}

                        {/* Complete Database Reference Answer & Explanation */}
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                            <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
                            <span>Reference Answer & Detailed Explanation</span>
                          </span>
                          <div className="p-4 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/15 border border-indigo-200/60 dark:border-indigo-800/30">
                            <FormattedDetailedAnswer content={fullExplanation} codeSnippet={fullCode} />
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ── 4. OPTIONAL INTERVIEW FEEDBACK SYSTEM ── */}
        {!feedbackSkipped && (
          <section
            aria-label="Interview Feedback"
            className="rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 sm:p-7 space-y-5 shadow-xs"
          >
            {feedbackSubmitted ? (
              <div className="flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/40 rounded-xl p-4">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Thank you for your feedback!</p>
                  <p className="text-xs opacity-85">Your genuine ratings have been recorded to improve SkillVerse AI.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Share Your Interview Experience
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                      Optional feedback helps us improve AI questioning, voice clarity, and avatar realism.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFeedbackSkipped(true)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-[#B4BFD6] dark:hover:text-white cursor-pointer"
                  >
                    Skip
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { key: 'overall', label: 'Overall Rating *' },
                    { key: 'experience', label: 'Interview Experience' },
                    { key: 'interviewerVoice', label: 'Interviewer & Voice Quality' },
                    { key: 'avatarRealism', label: 'Avatar Realism' },
                    { key: 'questionRelevance', label: 'Question Relevance' },
                  ].map(({ key, label }) => (
                    <div
                      key={key}
                      className="p-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/60 dark:bg-[#1B2436] space-y-2"
                    >
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</div>
                      <div className="flex items-center gap-1.5" role="group" aria-label={label}>
                        {[1, 2, 3, 4, 5].map((starVal) => {
                          const active = feedbackRatings[key] >= starVal;
                          return (
                            <button
                              key={starVal}
                              type="button"
                              onClick={() => setFeedbackRatings((prev) => ({ ...prev, [key]: starVal }))}
                              aria-label={`${starVal} out of 5 stars`}
                              className="p-0.5 cursor-pointer transition-transform hover:scale-110 focus:outline-none"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  active
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label htmlFor="interview-feedback-comment" className="text-xs font-semibold text-slate-700 dark:text-[#A8B5CA] block">
                    Written Feedback (Optional)
                  </label>
                  <textarea
                    id="interview-feedback-comment"
                    rows={3}
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="What worked well or what could be improved?"
                    className="w-full rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/80 dark:bg-[#0E1422] px-3.5 py-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-[#B4BFD6] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentFeatured}
                    onChange={(e) => setConsentFeatured(e.target.checked)}
                    className="rounded border-slate-300 dark:border-white/20 accent-indigo-600"
                  />
                  <span>I consent to featuring my positive review as a testimonial on SkillVerse AI.</span>
                </label>

                {feedbackError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{feedbackError}</p>
                )}

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setFeedbackSkipped(true)}
                    className="h-9 px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer"
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    disabled={feedbackSubmitting}
                    className="inline-flex items-center gap-2 h-9 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    {feedbackSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{feedbackSubmitting ? 'Submitting...' : 'Submit Feedback'}</span>
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default InterviewReportView;
