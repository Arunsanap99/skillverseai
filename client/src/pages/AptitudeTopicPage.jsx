import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  ShieldCheck,
  Award,
  Play,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { aptitudeService } from '../services/aptitudeService';
import { LoadingState } from '../components/common/LoadingState';

const DIFFICULTY_CONFIG = {
  easy: {
    label: 'Easy Tier',
    badge: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/25',
    border: 'border-emerald-200/80 dark:border-emerald-500/20 hover:border-emerald-400 dark:hover:border-emerald-500/40',
    btn: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20',
    description: 'Fundamental formulas, direct applications, and speed drills.',
  },
  medium: {
    label: 'Medium Tier',
    badge: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-500/25',
    border: 'border-amber-200/80 dark:border-amber-500/20 hover:border-amber-400 dark:hover:border-amber-500/40',
    btn: 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-500/20',
    description: 'Standard campus placement benchmark (TCS, Infosys, Wipro, Cognizant, Accenture).',
  },
  hard: {
    label: 'Hard Tier',
    badge: 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-500/25',
    border: 'border-rose-200/80 dark:border-rose-500/20 hover:border-rose-400 dark:hover:border-rose-500/40',
    btn: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-500/20',
    description: 'Advanced multi-variable constraints and Tier-1 product company benchmarks.',
  },
};

export const AptitudeTopicPage = () => {
  const { categoryId, topicId } = useParams();
  const navigate = useNavigate();

  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTopic() {
      try {
        setLoading(true);
        const data = await aptitudeService.getTopicById(topicId);
        setTopic(data);
      } catch (err) {
        console.error('Failed to load topic:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTopic();
  }, [topicId]);

  if (loading) {
    return <LoadingState message="Loading topic tests..." />;
  }

  if (!topic) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Topic not found.</p>
        <Link
          to={`/app/placement/aptitude/${categoryId}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Category</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200 max-w-7xl mx-auto">
      {/* 1. Header with Breadcrumbs */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-6 sm:p-7 shadow-xs space-y-4">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <Link
            to="/app/placement/aptitude"
            className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
          >
            Aptitude Hub
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            to={`/app/placement/aptitude/${categoryId}`}
            className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors capitalize"
          >
            {topic.categoryName || categoryId}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 dark:text-white font-semibold">{topic.title}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {topic.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Select your assessment tier below. Each test includes 15 fixed multiple-choice questions, total marks 15,
              with a 30-minute countdown timer, no negative marking, and step-by-step explanations revealed after submission.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              <span>30 Mins / Test</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>15 Total Marks</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. 3 Fixed Test Cards (Easy, Medium, Hard) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(topic.tests || []).map((test) => {
          const diff = test.difficulty || 'medium';
          const cfg = DIFFICULTY_CONFIG[diff] || DIFFICULTY_CONFIG.medium;

          return (
            <div
              key={test.id}
              className={`rounded-2xl border bg-white dark:bg-[#0C101A] p-6 shadow-xs flex flex-col justify-between transition-all duration-200 hover:shadow-md ${cfg.border}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border uppercase ${cfg.badge}`}>
                    {cfg.label}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">15 Questions</span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white capitalize">
                    {topic.title} — {diff} Test
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {cfg.description}
                  </p>
                </div>

                {/* Test Parameters Pill Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/[0.05] text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Duration:</span>
                    <strong className="font-mono">20 Minutes</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Questions:</span>
                    <strong className="font-mono">15 Fixed MCQs</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Negative Marking:</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">None (0.00)</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Passing Criteria:</span>
                    <strong className="font-mono">9 / 15 (60%)</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Retakes:</span>
                    <strong className="text-indigo-600 dark:text-indigo-400">Unlimited</strong>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => navigate(`/app/placement/aptitude/test/${test.id}`)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-98 ${cfg.btn}`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Assessment</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AptitudeTopicPage;
