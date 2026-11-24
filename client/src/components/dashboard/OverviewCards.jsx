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
      : 76;

  const completedMilestones = milestones.filter((m) => m.progress === 100).length;

  const cards = [
    {
      id: 'learning-progress',
      label: 'Curriculum Progress',
      value: `${avgMilestoneProgress}%`,
      detail: `${completedMilestones} of ${milestones.length || 6} milestones completed`,
      badge: '+14% this month',
      badgeClass: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
      icon: GraduationCap,
    },
    {
      id: 'dsa-problems',
      label: 'Problems Solved',
      value: metrics.dsaSolved || 142,
      detail: `${metrics.easySolved || 65} Easy · ${metrics.mediumSolved || 62} Med · ${metrics.hardSolved || 15} Hard`,
      badge: '+8 this week',
      badgeClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      icon: Code2,
    },
    {
      id: 'assessment-performance',
      label: 'Placement Readiness',
      value: `${metrics.assessmentAvgScore || 88}%`,
      detail: 'Verified against 14 benchmark evaluations',
      badge: 'Top 5% in batch',
      badgeClass: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      icon: Award,
    },
    {
      id: 'job-applications',
      label: 'Active Applications',
      value: metrics.activeApplications || 12,
      detail: `${metrics.shortlistedApplications || 3} shortlisted for technical rounds`,
      badge: '3 interviews pending',
      badgeClass: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      icon: Briefcase,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.id}
            className="p-5 border-slate-200 dark:border-[#1C2436] bg-white dark:bg-[#111622] hover:border-slate-300 dark:hover:border-[#2D3748] shadow-xs cursor-default space-y-3 dashboard-card-hover"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-[#8B949E]">
                {card.label}
              </span>
              <Icon className="w-4 h-4 text-slate-400 dark:text-[#8B949E]" />
            </div>

            <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
              {card.value}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#1C2436]">
              <div className="text-[11px] text-slate-500 dark:text-[#8B949E] truncate">
                {card.detail}
              </div>
              <span className={`inline-block text-[10px] font-medium font-mono px-2 py-0.5 rounded border ${card.badgeClass}`}>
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
