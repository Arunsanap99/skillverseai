import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Target,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  XCircle,
  Layers,
  Award,
  BookOpen,
  ArrowRight,
  TrendingUp,
  BarChart2,
  ShieldCheck,
  ChevronDown,
  Compass,
  FileCode,
  Zap,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { CAREER_ROLES } from '../../data/careerRolesData';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { cn } from '../../utils/cn';

export const SkillGapAnalysisTab = () => {
  const navigate = useNavigate();
  const {
    gapAnalysisTargetRoleId,
    setGapAnalysisTargetRoleId,
    getSkillGapAnalysis,
    openCareerDetails,
    setActiveTab,
    setActionPlanRoleId,
  } = useCareerAdvisorStore();

  const [activeFilterStatus, setActiveFilterStatus] = useState('All');

  const analysis = getSkillGapAnalysis();
  const { targetRole, matrix, summary, strengths, improvementAreas, categoryBreakdown } = analysis;

  const filteredMatrix = matrix.filter((item) => {
    if (activeFilterStatus === 'All') return true;
    return item.status === activeFilterStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Achieved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/40 shadow-xs">
            <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
            Achieved
          </span>
        );
      case 'Needs Improvement':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/40 shadow-xs">
            <AlertCircle className="w-3 h-3 text-amber-500 dark:text-amber-400" />
            Needs Polish
          </span>
        );
      case 'Missing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/40 shadow-xs">
            <XCircle className="w-3 h-3 text-rose-500 dark:text-rose-400" />
            Missing
          </span>
        );
      case 'Not Assessed':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-[#161D2E]/60 text-slate-600 dark:text-zinc-300 border border-[#DCE3EE] dark:border-[#303C50] shadow-xs">
            <HelpCircle className="w-3 h-3 text-slate-400 dark:text-zinc-400" />
            Not Assessed
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* 1. Target Role Selector Bar */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm dark:shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Target Career Role Selection
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-300">
            Evaluating your verified competencies, project experience, and assessments against <strong className="text-emerald-600 dark:text-emerald-400">{targetRole.title}</strong>.
          </p>
        </div>

        {/* Role Selector Dropdown */}
        <div className="relative min-w-[280px]">
          <select
            value={gapAnalysisTargetRoleId}
            onChange={(e) => setGapAnalysisTargetRoleId(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] rounded-2xl px-4 py-2.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-emerald-500 cursor-pointer shadow-xs appearance-none pr-9"
          >
            {CAREER_ROLES.map((role) => (
              <option key={role.id} value={role.id} className="bg-white dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC]">
                {role.title} ({role.sector})
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* 2. Visual Analysis KPI Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        {/* Metric 1: Readiness */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-center space-y-1 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
            Readiness Index
          </span>
          <div className="text-2xl sm:text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono">
            {summary.readinessPercentage}%
          </div>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">
            {summary.achievedCount} of {summary.totalSkills} Achieved
          </span>
        </div>

        {/* Metric 2: Achieved */}
        <button
          type="button"
          onClick={() => setActiveFilterStatus(activeFilterStatus === 'Achieved' ? 'All' : 'Achieved')}
          className={cn(
            'p-5 rounded-2xl border text-center space-y-1 transition-all cursor-pointer shadow-sm',
            activeFilterStatus === 'Achieved'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 ring-2 ring-emerald-500/40'
              : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] hover:border-emerald-500/40'
          )}
        >
          <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-300 tracking-wider block">
            Achieved
          </span>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {summary.achievedCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 block font-medium">Verified proof</span>
        </button>

        {/* Metric 3: Needs Improvement */}
        <button
          type="button"
          onClick={() => setActiveFilterStatus(activeFilterStatus === 'Needs Improvement' ? 'All' : 'Needs Improvement')}
          className={cn(
            'p-5 rounded-2xl border text-center space-y-1 transition-all cursor-pointer shadow-sm',
            activeFilterStatus === 'Needs Improvement'
              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 ring-2 ring-amber-500/40'
              : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] hover:border-amber-500/40'
          )}
        >
          <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-300 tracking-wider block">
            Needs Polish
          </span>
          <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 font-mono">
            {summary.needsImprovementCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 block font-medium">Below target level</span>
        </button>

        {/* Metric 4: Missing */}
        <button
          type="button"
          onClick={() => setActiveFilterStatus(activeFilterStatus === 'Missing' ? 'All' : 'Missing')}
          className={cn(
            'p-5 rounded-2xl border text-center space-y-1 transition-all cursor-pointer shadow-sm',
            activeFilterStatus === 'Missing'
              ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 ring-2 ring-rose-500/40'
              : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] hover:border-rose-500/40'
          )}
        >
          <span className="text-[10px] uppercase font-bold text-rose-700 dark:text-rose-300 tracking-wider block">
            Missing
          </span>
          <div className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 font-mono">
            {summary.missingCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 block font-medium">Not in profile</span>
        </button>

        {/* Metric 5: Not Assessed */}
        <button
          type="button"
          onClick={() => setActiveFilterStatus(activeFilterStatus === 'Not Assessed' ? 'All' : 'Not Assessed')}
          className={cn(
            'p-5 rounded-2xl border text-center space-y-1 transition-all cursor-pointer col-span-2 sm:col-span-1 shadow-sm',
            activeFilterStatus === 'Not Assessed'
              ? 'bg-slate-100 dark:bg-zinc-800/80 border-slate-400 dark:border-zinc-400 ring-2 ring-slate-400/40'
              : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] hover:border-slate-400'
          )}
        >
          <span className="text-[10px] uppercase font-bold text-slate-700 dark:text-zinc-300 tracking-wider block">
            Not Assessed
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-zinc-300 font-mono">
            {summary.notAssessedCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 block font-medium">Self-reported only</span>
        </button>
      </div>

      {/* 3. Category Breakdown & Visual Proficiency Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Category Breakdown Progress */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Category Proficiency Breakdown</h3>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">Avg. Level / 5.0</span>
          </div>

          <div className="space-y-3.5">
            {Object.entries(categoryBreakdown).map(([categoryName, data]) => {
              const reqPct = Math.round((data.requiredAvg / 5) * 100);
              const demPct = Math.round((data.demonstratedAvg / 5) * 100);

              return (
                <div key={categoryName} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{categoryName}</span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                      Demonstrated: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{data.demonstratedAvg}</strong> / Required: <strong className="text-emerald-600 dark:text-emerald-400">{data.requiredAvg}</strong>
                    </span>
                  </div>

                  {/* Dual comparison bar */}
                  <div className="space-y-1">
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-[#161D2E] rounded-full overflow-hidden flex items-center border border-[#DCE3EE] dark:border-[#303C50]">
                      <div
                        className="h-full bg-emerald-500/60 dark:bg-emerald-500/40 rounded-full"
                        style={{ width: `${reqPct}%` }}
                        title={`Required Level: ${data.requiredAvg}`}
                      />
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-[#161D2E] rounded-full overflow-hidden flex items-center border border-[#DCE3EE] dark:border-[#303C50]">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          data.demonstratedAvg >= data.requiredAvg ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400'
                        )}
                        style={{ width: `${demPct}%` }}
                        title={`Demonstrated Level: ${data.demonstratedAvg}`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-4 pt-2 text-[11px] text-slate-500 dark:text-zinc-400 border-t border-[#DCE3EE] dark:border-[#303C50]/80">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 dark:bg-emerald-500/40" />
              Required Level
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
              Demonstrated Level
            </span>
          </div>
        </div>

        {/* Strengths & Immediate Improvement Priorities */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Strengths Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-3 flex flex-col justify-between shadow-sm">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Award className="w-4 h-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Verified Strengths ({strengths.length})</h4>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                Competencies where your demonstrated evidence meets or exceeds target role expectations.
              </p>

              <div className="space-y-2 pt-1">
                {strengths.slice(0, 4).map((s, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-between text-xs"
                  >
                    <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{s.skill}</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full">
                      Lvl {s.demonstratedProficiency}/5
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              ✓ Ready for technical interview assessments
            </div>
          </div>

          {/* Improvement Priority Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-3 flex flex-col justify-between shadow-sm">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="w-4 h-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Priority Skill Gaps ({improvementAreas.length})</h4>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                Required competencies that need targeted exercises, project code, or benchmark tests.
              </p>

              <div className="space-y-2 pt-1">
                {improvementAreas.slice(0, 4).map((s, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] block">{s.skill}</span>
                      <span className="text-[10px] text-amber-700 dark:text-amber-300 font-medium">{s.status}</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 rounded-full">
                      Gap: -{s.gap || 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
              ⚡ Action plans available below
            </div>
          </div>
        </div>
      </div>

      {/* 4. Complete Skill Comparison Matrix Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Skill Comparison & Evidence Matrix</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
              Distinguishes self-reported claims from objectively demonstrated competencies across assessments and projects.
            </p>
          </div>

          {/* Status Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
            {['All', 'Achieved', 'Needs Improvement', 'Missing', 'Not Assessed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setActiveFilterStatus(st)}
                className={cn(
                  'px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  activeFilterStatus === st
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-slate-100 dark:bg-[#161D2E] text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white border border-[#DCE3EE] dark:border-[#303C50]'
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Matrix Table */}
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs min-w-[750px]">
            <thead>
              <tr className="border-b border-[#DCE3EE] dark:border-[#303C50]/80 text-slate-500 dark:text-zinc-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-3">Skill & Category</th>
                <th className="py-3 px-3 text-center">Required Lvl</th>
                <th className="py-3 px-3 text-center">Demonstrated Lvl</th>
                <th className="py-3 px-3 text-center">Gap</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Objective Evidence & Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#303C50]">
              {filteredMatrix.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                  {/* Skill & Category */}
                  <td className="py-3.5 px-3">
                    <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs block">{item.skill}</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">{item.category}</span>
                  </td>

                  {/* Required Lvl */}
                  <td className="py-3.5 px-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    Lvl {item.requiredProficiency}/5
                  </td>

                  {/* Demonstrated Lvl */}
                  <td className="py-3.5 px-3 text-center font-mono">
                    {item.demonstratedProficiency > 0 ? (
                      <span className={cn('font-bold', item.demonstratedProficiency >= item.requiredProficiency ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400')}>
                        Lvl {item.demonstratedProficiency}/5
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500 italic">0/5</span>
                    )}
                  </td>

                  {/* Gap */}
                  <td className="py-3.5 px-3 text-center font-mono font-bold">
                    {item.gap > 0 ? (
                      <span className="text-amber-600 dark:text-amber-400">-{item.gap}</span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400">0 (Met)</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-3 text-center">
                    {getStatusBadge(item.status)}
                  </td>

                  {/* Evidence & Action */}
                  <td className="py-3.5 px-3 space-y-1">
                    <span className="text-[11px] text-slate-700 dark:text-zinc-200 block leading-tight">
                      {item.evidence}
                    </span>
                    <div className="flex items-center gap-2 pt-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(item.moduleRoute)}
                        rightIcon={<ArrowRight className="w-3 h-3" />}
                        className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-400 dark:hover:text-emerald-400 p-0 h-auto font-semibold"
                      >
                        {item.moduleName}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Recommended Improvements Detail Cards */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Recommended Improvements & Skill Action Plans</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
              Structured coding exercises, learning resources, and benchmark exams to close your target role gaps.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (setActionPlanRoleId) setActionPlanRoleId(gapAnalysisTargetRoleId);
              if (setActiveTab) setActiveTab('action-plan');
            }}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 text-xs flex-shrink-0 rounded-xl bg-slate-50 dark:bg-transparent shadow-xs"
          >
            Open in Action Plan
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {improvementAreas.map((skillItem, idx) => (
            <div
              key={idx}
              className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] hover:border-emerald-500/30 dark:hover:border-emerald-500/40/40 transition-all space-y-3.5 flex flex-col justify-between shadow-sm"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{skillItem.skill}</h4>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{skillItem.category}</span>
                  </div>
                  {getStatusBadge(skillItem.status)}
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-200 leading-relaxed">
                  {skillItem.explanation}
                </p>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-1 text-xs">
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                    <span>Target Proficiency: </span>
                    <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Level {skillItem.requiredProficiency}/5</strong>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                    <span>Current Evidence: </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">{skillItem.evidence}</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block">Suggested Coding Exercise:</span>
                    <span className="text-slate-800 dark:text-zinc-200 text-xs">{skillItem.codingExercise}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 block">Recommended Resource:</span>
                    <span className="text-slate-800 dark:text-zinc-200 text-xs">{skillItem.resource}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">Benchmark Exam:</span>
                    <span className="text-slate-800 dark:text-zinc-200 text-xs">{skillItem.assessment}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#DCE3EE] dark:border-[#303C50]/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">Connected Module:</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(skillItem.moduleRoute)}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 text-xs rounded-xl bg-slate-50 dark:bg-transparent shadow-xs"
                >
                  {skillItem.moduleName}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
