import React from 'react';
import {
  Columns,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Briefcase,
  Layers,
  Sparkles,
  ArrowRight,
  Code2,
  Cpu,
  ShieldCheck,
  Award,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { CAREER_ROLES } from '../../data/careerRolesData';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { cn } from '../../utils/cn';

export const CareerComparisonTab = () => {
  const {
    comparisonRoleIds,
    toggleComparisonRole,
    getCareerComparison,
    openCareerDetails,
    getRecommendations,
  } = useCareerAdvisorStore();
  const studentProfile = useStudentProfileStore();

  const comparedRoles = getCareerComparison();
  const allRecommendations = getRecommendations();

  // Find match percentages for each role from recommendations
  const matchMap = new Map();
  allRecommendations.forEach((r) => matchMap.set(r.id, r.matchPercentage));

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* 1. Header & Role Selector Bar */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm dark:shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <Columns className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Multi-Career Role Comparison Matrix</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-0.5 leading-relaxed">
              Select up to three engineering disciplines to evaluate technical prerequisites, salary bands, and learning effort.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/15 px-3.5 py-1.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] flex-shrink-0 shadow-xs">
            {comparisonRoleIds.length}/3 Roles Selected
          </span>
        </div>

        {/* 11 Roles Quick-Toggle Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
          {CAREER_ROLES.map((role) => {
            const isSelected = comparisonRoleIds.includes(role.id);
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => toggleComparisonRole(role.id)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 shadow-xs',
                  isSelected
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                    : 'bg-slate-100 dark:bg-[#161D2E] text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white border border-[#DCE3EE] dark:border-[#303C50]'
                )}
              >
                <span>{isSelected ? '✓' : '+'}</span>
                <span>{role.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Side-by-Side Comparison Grid */}
      <div className="overflow-x-auto custom-scrollbar">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 min-w-[850px]">
          {comparedRoles.map((role) => {
            const matchScore = matchMap.get(role.id) || 75;

            return (
              <div
                key={role.id}
                className="rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] flex flex-col justify-between overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/40"
              >
                {/* Role Header */}
                <div className="p-6 border-b border-[#DCE3EE] dark:border-[#303C50] space-y-3 bg-gradient-to-b from-slate-50 to-white dark:from-[#151A24] dark:to-transparent">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400">
                      {role.sector}
                    </span>
                    <div className="text-right font-mono">
                      <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                        {matchScore}%
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-400 block uppercase font-semibold">Match</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                      {role.title}
                    </h3>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      {role.badge}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-200 leading-relaxed line-clamp-3">
                    {role.description}
                  </p>
                </div>

                {/* Attributes Comparison Body */}
                <div className="p-6 space-y-4 text-xs divide-y divide-slate-100 dark:divide-[#303C50]">
                  {/* Compensation & Market Demand */}
                  <div className="space-y-1.5 pt-0">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
                      Compensation & Hiring Market
                    </span>
                    <div className="flex justify-between items-baseline">
                      <span className="text-slate-500 dark:text-zinc-400 font-medium">Avg. Starting CTC:</span>
                      <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-sm">{role.averageStartingCtc}</span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-slate-500 dark:text-zinc-400 font-medium">Industry Hiring Demand:</span>
                      <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{role.demandLevel}</span>
                    </div>
                  </div>

                  {/* Estimated Learning Effort */}
                  <div className="space-y-1 pt-3.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
                      Estimated Preparation Effort
                    </span>
                    <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] block">
                      {role.estimatedEffort}
                    </span>
                  </div>

                  {/* Entry Requirements */}
                  <div className="space-y-1 pt-3.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
                      Placement Entry Prerequisites
                    </span>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                      {role.entryRequirements}
                    </p>
                  </div>

                  {/* Required Technical Skills */}
                  <div className="space-y-1.5 pt-3.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
                      Core Technical Skills ({role.requiredTechnicalSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.requiredTechnicalSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Primary Tools Stack */}
                  <div className="space-y-1.5 pt-3.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
                      Primary Tools & Technologies
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.primaryTools.map((tool, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-lg text-[10px] font-semibold bg-emerald-500/10 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-700 dark:text-[#A8B5CA]"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Daily Engineering Duties */}
                  <div className="space-y-1.5 pt-3.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
                      Key Daily Responsibilities
                    </span>
                    <ul className="space-y-1.5 text-slate-600 dark:text-zinc-300 text-xs">
                      {role.dailyResponsibilities.slice(0, 3).map((resp, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">•</span>
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Interview Preparation Focus */}
                  {role.interviewTopics && (
                    <div className="space-y-1.5 pt-3.5">
                      <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
                        Interview Focus (DSA / System Design)
                      </span>
                      <div className="space-y-1 text-xs text-slate-600 dark:text-zinc-300">
                        <div>
                          <strong className="text-emerald-600 dark:text-emerald-400">DSA: </strong>
                          {(role.interviewTopics.dsa || []).slice(0, 2).join(', ')}
                        </div>
                        <div>
                          <strong className="text-sky-700 dark:text-sky-300">Design: </strong>
                          {(role.interviewTopics.systemDesign || []).slice(0, 2).join(', ')}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Action */}
                <div className="p-5 bg-slate-50 dark:bg-[#161D2E] border-t border-[#DCE3EE] dark:border-[#303C50]">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openCareerDetails(role.id)}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    className="w-full bg-emerald-500 text-slate-950 font-bold font-bold text-xs rounded-xl shadow-xs"
                  >
                    View Career Blueprint
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
