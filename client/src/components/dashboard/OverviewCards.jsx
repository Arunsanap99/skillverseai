import React from 'react';
import {
  GraduationCap,
  Code2,
  Award,
  Briefcase,
  TrendingUp,
} from 'lucide-react';
import { Card } from '../ui/Card';

export const OverviewCards = ({ metrics = {}, milestones = [] }) => {
  const avgMilestoneProgress =
    milestones.length > 0
      ? Math.round(
          milestones.reduce((sum, m) => sum + (m.progress || 0), 0) / milestones.length
        )
      : 0;

  const completedMilestones = milestones.filter((m) => m.progress === 100).length;
  const dsaSolved = Number(metrics.dsaSolved ?? 0);
  const assessmentAvg = Number(metrics.assessmentAvgScore ?? 0);
  const benchmarksPassed = Number(metrics.benchmarksPassed ?? 0);
  const activeApps = Number(metrics.activeApplications ?? 0);
  const shortlistedApps = Number(metrics.shortlistedApplications ?? 0);

  const cards = [
    {
      id: 'learning-progress',
      label: 'Curriculum Progress',
      value: `${avgMilestoneProgress}%`,
      detail: `${completedMilestones} of ${milestones.length} milestones completed`,
      badge: avgMilestoneProgress > 0 ? 'In progress' : 'Getting started',
      badgeClass: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
      icon: GraduationCap,
    },
    {
      id: 'dsa-problems',
      label: 'Problems Solved',
      value: dsaSolved,
      detail: `${metrics.easySolved ?? 0} Easy · ${metrics.mediumSolved ?? 0} Med · ${metrics.hardSolved ?? 0} Hard`,
      badge: dsaSolved > 0 ? 'Live synced' : 'Start solving',
      badgeClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      icon: Code2,
    },
    {
      id: 'assessment-performance',
      label: 'Placement Readiness',
      value: `${assessmentAvg}%`,
      detail: `Verified against ${benchmarksPassed} benchmark evaluations`,
      badge: benchmarksPassed > 0 ? 'Verified' : 'No tests yet',
      badgeClass: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      icon: Award,
    },
    {
      id: 'job-applications',
      label: 'Saved & Active Roles',
      value: activeApps,
      detail: `${shortlistedApps} shortlisted for technical rounds`,
      badge: activeApps > 0 ? 'Tracked' : 'Explore jobs',
      badgeClass: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      icon: Briefcase,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.id}
            className="p-3.5 sm:p-5 rounded-2xl sm:rounded-xl border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] hover:border-slate-300 dark:hover:border-[#2D3748] shadow-xs cursor-default space-y-2.5 sm:space-y-3 dashboard-card-hover"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-[#8B949E] truncate">
                {card.label}
              </span>
              <span className="w-7 h-7 sm:w-auto sm:h-auto rounded-lg sm:rounded-none bg-indigo-500/10 sm:bg-transparent flex items-center justify-center shrink-0">
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 sm:text-slate-400 dark:text-indigo-400 sm:dark:text-[#8B949E]" />
              </span>
            </div>

            <div className="text-xl sm:text-3xl font-bold font-mono text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              {card.value}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#303C50]">
              <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#8B949E] truncate">
                {card.detail}
              </div>
              <span className={`inline-block text-[9px] sm:text-[10px] font-medium font-mono px-1.5 sm:px-2 py-0.5 rounded border truncate max-w-full ${card.badgeClass}`}>
                {card.badge}
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default OverviewCards;
