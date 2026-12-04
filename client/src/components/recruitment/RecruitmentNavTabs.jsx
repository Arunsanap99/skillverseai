import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutGrid,
  Briefcase,
  Building2,
  GraduationCap,
  Sparkles,
  TrendingUp,
  Globe,
  Bookmark,
} from 'lucide-react';

const TABS = [
  { to: '/app/recruitment', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/app/recruitment/jobs', label: 'Explore Jobs', icon: Briefcase },
  { to: '/app/recruitment/companies', label: 'Companies A–Z', icon: Building2 },
  { to: '/app/recruitment/fresher', label: 'Fresher Jobs', icon: GraduationCap },
  { to: '/app/recruitment/internships', label: 'Internships', icon: Sparkles },
  { to: '/app/recruitment/experienced', label: 'Experienced', icon: TrendingUp },
  { to: '/app/recruitment/remote', label: 'Remote Jobs', icon: Globe },
  { to: '/app/recruitment/saved', label: 'Saved Jobs', icon: Bookmark },
];

export const RecruitmentNavTabs = () => {
  return (
    <nav
      aria-label="Recruitment navigation"
      className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6 border-b border-slate-200 dark:border-[#34435E] scrollbar-none"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={Boolean(tab.end)}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white dark:bg-[#5064F5] dark:text-[#F4F6FC] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C] hover:text-slate-900 dark:hover:text-white'
              }`
            }
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
