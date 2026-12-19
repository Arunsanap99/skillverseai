import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <nav
      aria-label="Recruitment navigation"
      className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 xl:mb-6 xl:border-b border-app-border"
    >
      <select
        aria-label="Recruitment section"
        value={TABS.find((tab) => tab.end ? pathname === tab.to : pathname.startsWith(tab.to))?.to || TABS[0].to}
        onChange={(event) => navigate(event.target.value)}
        className="xl:hidden w-full px-3 h-11 rounded-lg border border-app-border text-app-text bg-app-card"
      >
        {TABS.map((tab) => <option key={tab.to} value={tab.to}>{tab.label}</option>)}
      </select>
      {TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={Boolean(tab.end)}
            className={({ isActive }) =>
              `hidden xl:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors shrink-0 ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151E35] hover:text-slate-900 dark:hover:text-white'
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
