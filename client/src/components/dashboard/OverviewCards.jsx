import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Code2,
  Award,
  Briefcase,
} from 'lucide-react';
import { Card } from '../ui/Card';

export const OverviewCards = ({ metrics = {}, milestones = [] }) => {
  const navigate = useNavigate();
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
      badgeClass: 'text-indigo-600 dark:text-[#748BFF] bg-indigo-500/10 border-indigo-500/20',
      icon: GraduationCap,
      to: '/app/career/advisor',
    },
    {
      id: 'dsa-problems',
      label: 'Problems Solved',
      value: dsaSolved,
      detail: `${metrics.easySolved ?? 0} Easy · ${metrics.mediumSolved ?? 0} Med · ${metrics.hardSolved ?? 0} Hard`,
      badge: dsaSolved > 0 ? 'Live synced' : 'Start solving',
      badgeClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      icon: Code2,
      to: '/app/learning/dsa-platform',
    },
    {
      id: 'assessment-performance',
      label: 'Placement Readiness',
      value: `${assessmentAvg}%`,
      detail: `Verified against ${benchmarksPassed} benchmark evaluations`,
      badge: benchmarksPassed > 0 ? 'Verified' : 'No tests yet',
      badgeClass: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      icon: Award,
      to: '/app/placement/aptitude',
    },
    {
      id: 'job-applications',
      label: 'Saved & Active Roles',
      value: activeApps,
      detail: `${shortlistedApps} shortlisted for technical rounds`,
      badge: activeApps > 0 ? 'Tracked' : 'Explore jobs',
      badgeClass: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
      icon: Briefcase,
      to: '/app/recruitment',
    },
  ];

  return (
    <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.id}
            variant="interactive"
            onClick={() => navigate(card.to)}
            className="h-full flex flex-col justify-between p-4 sm:p-5 space-y-2.5 sm:space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-[#B4BFD6] leading-snug">
                {card.label}
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 dark:text-[#748BFF]" />
              </span>
            </div>

            <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-[#F4F6FC] tracking-tight">
              {card.value}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#24324E]">
              <div className="text-[11px] text-slate-500 dark:text-[#B4BFD6] leading-snug">
                {card.detail}
              </div>
              <span className={`inline-block text-[10px] font-medium font-mono px-2 py-0.5 rounded border max-w-full ${card.badgeClass}`}>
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
