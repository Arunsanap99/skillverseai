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
    <div className="space-y-4 pb-4 animate-in fade-in duration-200">
      {/* 1. Header & Role Selector Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border space-y-4 shadow-sm dark:shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-app-text flex items-center gap-2">
              <Columns className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Multi-Career Role Comparison Matrix</span>
            </h2>
            <p className="text-xs sm:text-sm text-app-muted mt-0.5 leading-relaxed">
              Select up to three engineering disciplines to evaluate technical prerequisites, salary bands, and learning effort.
            </p>
          </div>
          <span className="text-xs tabular-nums font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/15 px-3.5 py-1.5 rounded-xl border border-app-border flex-shrink-0 shadow-xs">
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
                    ? 'bg-indigo-600 text-white hover:bg-indigo-500 font-bold shadow-md shadow-emerald-500/20'
                    : 'bg-slate-100 dark:bg-app-card text-app-muted hover:text-slate-900 dark:hover:text-white border border-app-border'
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
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-4">
          {comparedRoles.map((role) => {
            const matchScore = matchMap.get(role.id);

            return (
              <div
                key={role.id}
                className="rounded-2xl bg-app-card border border-app-border flex flex-col justify-between overflow-hidden shadow-sm dark:shadow-none"
              >
                {/* Role Header */}
                <div className="p-4 sm:p-5 border-b border-app-border space-y-3 bg-gradient-to-b from-app-input/70 to-transparent">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-500/10 dark:bg-emerald-500/15 border border-app-border text-emerald-600 dark:text-emerald-400">
                      {role.sector}
                    </span>
                    <div className="text-right tabular-nums">
                      <span className={matchScore == null ? "text-xs text-app-muted" : "text-xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums"}>
                        {matchScore == null ? 'Not assessed' : matchScore + '%'}
                      </span>
                      <span className="text-[11px] text-app-muted block uppercase font-semibold">Match</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-app-text tracking-tight">
                      {role.title}
                    </h3>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      {role.badge}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-app-muted leading-relaxed line-clamp-3">
                    {role.description}
                  </p>
                </div>

                {/* Attributes Comparison Body */}
                <div className="p-6 space-y-4 text-xs divide-y divide-app-border">
                  {/* Compensation & Market Demand */}
                  <div className="space-y-1.5 pt-0">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-normal block">
                      Compensation & Hiring Market
                    </span>
                    <div className="flex justify-between items-baseline">
                      <span className="text-app-muted font-medium">Avg. Starting CTC:</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums text-sm">{role.averageStartingCtc}</span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-app-muted font-medium">Industry Hiring Demand:</span>
                      <span className="font-bold text-app-text">{role.demandLevel}</span>
                    </div>
                  </div>

                  {/* Estimated Learning Effort */}
                  <div className="space-y-1 pt-3.5">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-normal block">
                      Estimated Preparation Effort
                    </span>
                    <span className="font-bold text-app-text block">
                      {role.estimatedEffort}
                    </span>
                  </div>

                  {/* Entry Requirements */}
                  <div className="space-y-1 pt-3.5">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-normal block">
                      Placement Entry Prerequisites
                    </span>
                    <p className="text-xs text-app-muted leading-relaxed">
                      {role.entryRequirements}
                    </p>
                  </div>

                  {/* Required Technical Skills */}
                  <div className="space-y-1.5 pt-3.5">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-normal block">
                      Core Technical Skills ({role.requiredTechnicalSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.requiredTechnicalSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-app-card border border-app-border text-emerald-600 dark:text-emerald-400"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Primary Tools Stack */}
                  <div className="space-y-1.5 pt-3.5">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-normal block">
                      Primary Tools & Technologies
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {role.primaryTools.map((tool, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-500/10 dark:bg-app-card border border-app-border text-emerald-700 dark:text-app-muted"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Daily Engineering Duties */}
                  <div className="space-y-1.5 pt-3.5">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-normal block">
                      Key Daily Responsibilities
                    </span>
                    <ul className="space-y-1.5 text-app-muted text-xs">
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
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-normal block">
                        Interview Focus (DSA / System Design)
                      </span>
                      <div className="space-y-1 text-xs text-app-muted">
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
                <div className="p-5 bg-app-input border-t border-app-border">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openCareerDetails(role.id)}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    className="w-full bg-indigo-600 text-white hover:bg-indigo-500 font-semibold text-xs rounded-xl shadow-xs"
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
