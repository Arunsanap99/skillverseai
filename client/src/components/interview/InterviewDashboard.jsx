import React, { useEffect } from 'react';
import {
  ArrowRight,
  Clock,
  Calendar,
  Briefcase,
  ChevronRight,
  BookOpen,
  Mic,
  History,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';

/**
 * SkillVerse AI — Screen 1: Mock Interview Dashboard
 *
 * Clean, calm Operate-mode workspace entry:
 * - Single elevated studio hero container without nested-card clutter
 * - Clear 48px primary CTA aligned with portal accent tokens
 * - Honest capability summary aligned with the simplified Q&A report flow
 * - Scannable past sessions ledger with skeleton loading and helpful empty state
 */
export const InterviewDashboard = () => {
  const {
    history = [],
    isLoading,
    fetchInitialData,
    setStage,
    viewReport,
  } = useInterviewStore();

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const hasHistory = Array.isArray(history) && history.length > 0;

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1080px] mx-auto space-y-10">
        {/* 1. Primary Studio Launch Surface */}
        <section
          aria-labelledby="interview-hero-heading"
          className="relative rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] p-7 sm:p-11 lg:p-12 shadow-xs overflow-hidden text-center"
        >
          {/* Subtle top ambient light in dark mode */}
          <div
            aria-hidden="true"
            className="hidden dark:block absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-indigo-500/12 rounded-full blur-3xl pointer-events-none"
          />

          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <h1
              id="interview-hero-heading"
              className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.15]"
            >
              Practice for Your Next Interview
            </h1>

            <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl mx-auto">
              Simulate realistic technical, system design, core CS, and resume-based interviews tailored to your target role and experience level.
            </p>

            {/* Primary Action Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setStage('type-select')}
                className="group inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-[15px] font-semibold shadow-sm transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0F17] active:scale-[0.99]"
              >
                <span>Start Interview</span>
                <ArrowRight className="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform duration-150" aria-hidden="true" />
              </button>
            </div>

            {/* Clean Unboxed Capability Highlights (Zero nested cards) */}
            <div className="pt-8 mt-4 border-t border-slate-100 dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    4 Tailored Tracks
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                    Role, Skill, Core CS, and Resume-based sessions.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    Voice & Coding Studio
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                    Live narration, voice dictation, and code editor.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    Detailed Solutions
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                    Review your answers alongside database explanations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Past Practice Sessions Ledger */}
        <section aria-labelledby="past-sessions-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2
                id="past-sessions-heading"
                className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight"
              >
                Past Practice Sessions
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
                Review questions asked, your saved responses, and detailed database answers.
              </p>
            </div>

            {hasHistory && (
              <span className="self-start sm:self-auto text-xs font-mono font-medium tabular-nums text-slate-600 dark:text-slate-400 bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] px-2.5 py-1 rounded-md">
                {history.length} {history.length === 1 ? 'Session' : 'Sessions'}
              </span>
            )}
          </div>

          {isLoading && !hasHistory ? (
            <div
              aria-label="Loading practice sessions"
              className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden"
            >
              {[0, 1].map((skeletonIdx) => (
                <div key={skeletonIdx} className="p-5 flex items-center justify-between gap-4 animate-pulse">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
                    <div className="space-y-2">
                      <div className="h-4 w-44 rounded bg-slate-100 dark:bg-white/[0.06]" />
                      <div className="h-3 w-32 rounded bg-slate-100 dark:bg-white/[0.06]" />
                    </div>
                  </div>
                  <div className="h-9 w-28 rounded-lg bg-slate-100 dark:bg-white/[0.06]" />
                </div>
              ))}
            </div>
          ) : !hasHistory ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] p-8 sm:p-10 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto">
                <History className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No practice sessions recorded yet
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Complete a mock interview to review your saved answers alongside complete explanations and code snippets.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden shadow-2xs">
              {history.slice(0, 8).map((item, idx) => {
                const dateStr = item.completedAt
                  ? new Date(item.completedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recent Session';

                const roleName =
                  item.config?.roleTitle ||
                  item.config?.role ||
                  'Software Developer';

                const trackTag =
                  item.config?.interviewType ||
                  (item.config?.track === 'skill'
                    ? 'Skill-Based'
                    : item.config?.track === 'core'
                    ? 'Core Subject'
                    : item.config?.track === 'resume'
                    ? 'Resume-Based'
                    : 'Role-Based');

                const questionCount =
                  (Array.isArray(item.questions) && item.questions.length) ||
                  (Array.isArray(item.transcripts) && item.transcripts.length) ||
                  null;

                const handleOpenReport = () => {
                  if (viewReport) {
                    viewReport(item);
                  } else {
                    useInterviewStore.setState({ activeReport: item, stage: 'report' });
                  }
                };

                return (
                  <div
                    key={item.interviewId || `hist_${idx}`}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors duration-150"
                  >
                    {/* Left: Role Info + Session Metadata */}
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/[0.08] flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0 mt-0.5 sm:mt-0">
                        <Briefcase className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[15px] font-semibold text-slate-900 dark:text-white">
                            {roleName}
                          </span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                            {trackTag}
                          </span>
                          {item.config?.difficulty && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 border border-slate-200/70 dark:border-white/[0.06]">
                              {item.config.difficulty}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            <span>{dateStr}</span>
                          </span>
                          {item.durationMinutes && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                              <span>{item.durationMinutes} min</span>
                            </span>
                          )}
                          {questionCount !== null && (
                            <span className="inline-flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                              <span>{questionCount} {questionCount === 1 ? 'Question' : 'Questions'}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: View Report Action */}
                    <div className="flex items-center justify-end pl-[54px] sm:pl-0">
                      <button
                        type="button"
                        onClick={handleOpenReport}
                        className="h-9 px-4 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.2] transition-all duration-150 cursor-pointer flex items-center gap-1.5 shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <span>View Report</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default InterviewDashboard;
