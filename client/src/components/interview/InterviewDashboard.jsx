import React, { useEffect } from 'react';
import {
  Sparkles,
  ArrowRight,
  Clock,
  Award,
  CheckCircle2,
  Calendar,
  Briefcase,
  Code2,
  BookOpen,
  FileText,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';

/**
 * SkillVerse AI — Screen 1: Mock Interview Dashboard (Executive UI)
 *
 * Implements a high-craft, professional workspace entry:
 * - Subtle ambient depth and lighting without garish gradients
 * - Architecturally grounded hero card with clear visual hierarchy
 * - High-contrast typography and tactile 48px primary CTA
 * - 3-pillar capability indicators (Targeted Tracks, Adaptive Follow-ups, Comprehensive Rubric)
 * - Refined, scannable past practice sessions ledger with score indicators
 */
export const InterviewDashboard = () => {
  const {
    history = [],
    fetchInitialData,
    setStage,
    viewReport,
  } = useInterviewStore();

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1120px] mx-auto space-y-10">
        
        {/* =====================================================================
            1. HERO STUDIO STAGE
            ===================================================================== */}
        <div className="relative rounded-[20px] border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] p-8 sm:p-12 lg:p-14 shadow-sm overflow-hidden text-center">
          {/* Subtle top ambient radial glow (dark mode) */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-indigo-500/10 dark:bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            {/* Main Heading */}
            <h1 className="text-[32px] sm:text-[38px] lg:text-[42px] font-[750] tracking-[-0.02em] text-slate-900 dark:text-white leading-[1.15]">
              Practice for Your Next Interview
            </h1>

            {/* Value Proposition Description */}
            <p className="text-[15px] sm:text-[16px] text-slate-600 dark:text-slate-400 leading-[1.6] max-w-xl mx-auto">
              Build confidence with realistic, AI-powered mock interviews tailored to your exact target role, technologies, and career milestones.
            </p>

            {/* Primary Action Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setStage('type-select')}
                className="group relative inline-flex items-center justify-center gap-3 h-[48px] px-8 rounded-[12px] bg-indigo-600 hover:bg-indigo-500 text-white text-[15px] font-[650] shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_16px_rgba(99,102,241,0.25)] hover:shadow-[0_2px_4px_rgba(0,0,0,0.1),0_6px_20px_rgba(99,102,241,0.35)] transition-all duration-150 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-[#0B0F17] active:scale-[0.99]"
              >
                <span>Start Interview</span>
                <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-150" />
              </button>
            </div>

            {/* Architectural Trust / Capability Indicators */}
            <div className="pt-8 border-t border-slate-100 dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
              <div className="flex items-start gap-3 p-2.5 rounded-[10px] bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.04]">
                <div className="w-8 h-8 rounded-[8px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-200/50 dark:border-indigo-800/30">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-[13px] font-[600] text-slate-900 dark:text-white">
                    4 Tailored Tracks
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                    Role, Skill, Core CS & Resume-based practice.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-[10px] bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.04]">
                <div className="w-8 h-8 rounded-[8px] bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 border border-purple-200/50 dark:border-purple-800/30">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-[13px] font-[600] text-slate-900 dark:text-white">
                    Adaptive Follow-Ups
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                    Probes trade-offs, Big-O, and edge cases.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-[10px] bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.04]">
                <div className="w-8 h-8 rounded-[8px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200/50 dark:border-emerald-800/30">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-[13px] font-[600] text-slate-900 dark:text-white">
                    Verified Feedback
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                    Rubric scores, strengths, and recommendations.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================================
            2. PAST PRACTICE SESSIONS (EXECUTIVE LEDGER)
            ===================================================================== */}
        {Array.isArray(history) && history.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[18px] sm:text-[20px] font-[650] text-slate-900 dark:text-white tracking-tight">
                  Past Practice Sessions
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Review transcripts, category breakdowns, and performance analytics.
                </p>
              </div>
              <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] px-2.5 py-1 rounded-[6px]">
                {history.length} {history.length === 1 ? 'Session' : 'Sessions'} Recorded
              </span>
            </div>

            <div className="rounded-[14px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden shadow-2xs">
              {history.slice(0, 6).map((item, idx) => {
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
                  item.config?.track ||
                  'Technical';

                const score = Number(item.overallScore) || 0;
                const isHigh = score >= 80;
                const isMid = score >= 60 && score < 80;

                return (
                  <div
                    key={item.interviewId || `hist_${idx}`}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Left: Role Info + Metadata */}
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-10 h-10 rounded-[10px] bg-slate-100 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/[0.08] flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0 mt-0.5 sm:mt-0">
                        <Briefcase className="w-4 h-4 stroke-[1.8]" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[15px] font-[600] text-slate-900 dark:text-white">
                            {roleName}
                          </span>
                          <span className="text-[11px] font-[600] px-2 py-0.5 rounded-[4px] bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                            {trackTag}
                          </span>
                          {item.hiringRecommendation && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-[600] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                              {item.hiringRecommendation}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{dateStr}</span>
                          </span>
                          {item.durationMinutes && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{item.durationMinutes} min</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Score Metric + Report CTA */}
                    <div className="flex items-center justify-between sm:justify-end gap-5 pl-13 sm:pl-0">
                      <div className="text-right space-y-0.5">
                        <div
                          className={`text-[15px] font-[700] ${
                            isHigh
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : isMid
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {score}%
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                          Overall Score
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (viewReport) {
                            viewReport(item);
                          } else {
                            useInterviewStore.setState({ activeReport: item, stage: 'report' });
                          }
                        }}
                        className="h-[36px] px-4 rounded-[8px] border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] text-xs font-[600] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.2] transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                      >
                        <span>View Report</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewDashboard;
