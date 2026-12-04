import React from 'react';
import {
  TrendingUp,
  Target,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Compass,
  ArrowRight,
  Sparkles,
  BarChart3,
  Calendar,
  Layers,
  FileText,
  Briefcase,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { useDashboardStore } from '../../stores/useDashboardStore';
import { CAREER_ROLES } from '../../data/careerRolesData';
import { cn } from '../../utils/cn';
import { Link } from 'react-router-dom';

export const CareerInsightsTab = () => {
  const {
    actionPlanRoleId,
    careerPreferences,
    activities,
    isAssessmentCompleted,
    completedAt,
    getSkillGapAnalysis,
    getCurrentActionPlan,
    getReadinessMetrics,
    setActiveTab,
  } = useCareerAdvisorStore();

  const studentProfile = useStudentProfileStore();
  const dashboardRoadmap = useDashboardStore((state) => state.milestones || []);

  const readiness = getReadinessMetrics();
  const skillGaps = getSkillGapAnalysis();
  const actionPlan = getCurrentActionPlan();

  const totalMilestones = actionPlan.length;
  const completedMilestones = actionPlan.filter((m) => m.status === 'Completed').length;
  const inProgressMilestones = actionPlan.filter((m) => m.status === 'In Progress').length;

  let totalTasks = 0;
  let completedTasks = 0;
  actionPlan.forEach((m) => {
    totalTasks += m.tasks?.length || 0;
    completedTasks += m.tasks?.filter((t) => t.completed).length || 0;
  });

  const milestoneProgressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const currentRoleObj = CAREER_ROLES.find((r) => r.id === actionPlanRoleId) || {
    id: actionPlanRoleId,
    title: actionPlanRoleId
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' '),
    category: 'Engineering',
  };

  const missingSkills = skillGaps?.missing || [];
  const weakSkills = skillGaps?.needsImprovement || [];
  const achievedSkills = skillGaps?.achieved || [];
  const notAssessedSkills = skillGaps?.notAssessed || [];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* 1. Executive Summary Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Selected Goal */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md space-y-2.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-medium">
            <span>Selected Career Goal</span>
            <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-snug">
            {currentRoleObj.title}
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400">
              {currentRoleObj.category}
            </span>
            <span className="text-xs text-slate-600 dark:text-zinc-300">
              {careerPreferences.expectedCtc ? 'Target: ' + careerPreferences.expectedCtc.split('(')[0] : 'Tier-1 Target'}
            </span>
          </div>
        </div>

        {/* Card 2: Readiness Score */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md space-y-2.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-medium">
            <span>Placement Readiness</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight font-mono">
            {readiness.overallScore}% <span className="text-xs text-slate-500 dark:text-zinc-400 font-normal">Readiness Index</span>
          </p>
          <p className="text-xs text-slate-600 dark:text-zinc-300">
            Based on {readiness.completedItems} of {readiness.totalItems} verified milestones
          </p>
        </div>

        {/* Card 3: Action Plan Velocity */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md space-y-2.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-medium">
            <span>Milestones Velocity</span>
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight font-mono">
            {completedMilestones} <span className="text-xs text-slate-500 dark:text-zinc-400 font-normal">/ {totalMilestones} Completed</span>
          </p>
          <div className="w-full h-2 bg-slate-100 dark:bg-[#161D2E] rounded-full overflow-hidden border border-[#DCE3EE] dark:border-[#303C50]">
            <div
              className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
              style={{ width: `${milestoneProgressPct}%` }}
            />
          </div>
        </div>

        {/* Card 4: Assessment Status */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md space-y-2.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-medium">
            <span>Discovery Diagnostic</span>
            <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'text-sm font-bold',
                isAssessmentCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
              )}
            >
              {isAssessmentCompleted ? 'Assessment Verified' : 'Action Recommended'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-300">
            {isAssessmentCompleted
              ? `Completed on ${new Date(completedAt || Date.now()).toLocaleDateString()}`
              : '8-question technical diagnostic pending'}
          </p>
        </div>
      </section>

      {/* 2. Main Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Skill Gap Breakdown (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  Skill Gap Matrix for {currentRoleObj.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
                  Deterministic breakdown of your verified competencies versus role requirements.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('gap-analysis')}
                className="text-xs border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl bg-slate-50 dark:bg-transparent shadow-xs"
              >
                Full Matrix
              </Button>
            </div>

            {/* Status Pills Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/35 text-center">
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">{achievedSkills.length}</p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">Achieved</p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/35 text-center">
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">{weakSkills.length}</p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 font-bold">Needs Polish</p>
              </div>
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/35 text-center">
                <p className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">{missingSkills.length}</p>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 font-bold">Missing</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-[#161D2E]/60 border border-[#DCE3EE] dark:border-[#303C50] text-center">
                <p className="text-2xl font-black text-slate-700 dark:text-zinc-300 font-mono">{notAssessedSkills.length}</p>
                <p className="text-[11px] text-slate-600 dark:text-zinc-300 font-bold">Not Assessed</p>
              </div>
            </div>

            {/* Critical Missing Skills List */}
            {missingSkills.length > 0 && (
              <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 space-y-2.5">
                <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs font-bold">
                  <ShieldAlert className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                  <span>Critical Placement Gaps to Bridge:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {missingSkills.map((s, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-900/50 border border-rose-200 dark:border-rose-500/35 text-rose-800 dark:text-rose-100 font-semibold"
                    >
                      {typeof s === 'string' ? s : s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Plan Milestone Checklist View */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                  Active Action Plan Sprints
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('action-plan')}
                  className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-400 dark:hover:text-white font-bold"
                >
                  Manage Sprints →
                </button>
              </div>

              <div className="space-y-2">
                {actionPlan.slice(0, 4).map((m, idx) => {
                  const mDone = m.status === 'Completed';
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-xs shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'w-7 h-7 rounded-xl flex items-center justify-center text-[10px] font-bold border',
                            mDone
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400'
                              : 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/30 dark:border-[#303C50] text-emerald-600 dark:text-emerald-400'
                          )}
                        >
                          {mDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>
                        <div>
                          <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs sm:text-sm">{m.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400">{m.estimatedDuration}</p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          'text-[10px] font-bold px-2.5 py-0.5 rounded-full border',
                          mDone
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : m.status === 'In Progress'
                            ? 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/30 dark:border-[#303C50] text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-zinc-800 border-slate-300 dark:border-[#303C50] text-slate-600 dark:text-zinc-400'
                        )}
                      >
                        {m.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Recommended Next Actions & Career Activity Log */}
        <div className="space-y-6">
          {/* Recommended Next Actions */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                Recommended Next Actions
              </h3>
            </div>

            <div className="space-y-3">
              {/* Action 1: Skill Gap */}
              {missingSkills.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-1.5 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    High Placement Impact
                  </span>
                  <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Benchmark: {typeof missingSkills[0] === 'string' ? missingSkills[0] : missingSkills[0].name}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-normal">
                    Demonstrate proficiency to increase your ATS keyword score and pass role screening.
                  </p>
                  <Link
                    to="/app/learning/skill-assessments"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline pt-1"
                  >
                    Start Assessment Benchmark <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              )}

              {/* Action 2: Resume */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-1.5 shadow-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Recruiter Screening
                </span>
                <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Audit ATS Heuristic Resume
                </p>
                <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-normal">
                  Verify action verbs, bullet density, and technical skills match for {currentRoleObj.title}.
                </p>
                <Link
                  to="/app/career/resume-builder"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline pt-1"
                >
                  Open AI Resume Builder <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {/* Action 3: Chat with Coach */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-1.5 shadow-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  AI Guidance
                </span>
                <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Consult AI Career Coach
                </p>
                <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-normal">
                  Ask tailored questions about placement rounds, projects, or internship readiness.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('coach')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline pt-1 cursor-pointer"
                >
                  Start Coach Conversation <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Career Activity Audit Log */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                Career Activity Log
              </h3>
              <Clock className="w-4 h-4 text-slate-400 dark:text-zinc-400" />
            </div>

            <div className="space-y-3.5">
              {activities.slice(0, 5).map((act) => (
                <div key={act.id} className="flex items-start gap-3 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400 mt-1 flex-shrink-0 shadow-xs" />
                  <div className="space-y-0.5 flex-1">
                    <p className="font-bold text-slate-900 dark:text-zinc-100">{act.title}</p>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-snug">{act.desc}</p>
                    <p className="text-[10px] text-slate-400 dark:text-zinc-500 pt-0.5">{act.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
