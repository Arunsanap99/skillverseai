import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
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
  const navRef = React.useRef(null);
  const { pathname } = useLocation();
  React.useLayoutEffect(() => {
    const nav = navRef.current;
    const active = nav.querySelector('[aria-current="page"]');
    if (!active) return;
    const centerTab = () => {
      nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    };
    const observer = new ResizeObserver(centerTab);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <div className="sticky top-0 z-20 -mx-1 px-1 py-2.5 bg-slate-50/95 dark:bg-[#0B1222]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#24324E]">
      <div className="relative">
        <nav
          ref={navRef}
          aria-label="Recruitment navigation"
          className="flex items-center gap-1.5 overflow-x-auto pr-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={Boolean(tab.end)}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg border text-[13px] font-medium whitespace-nowrap transition-colors shrink-0 ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-[#5064F5] dark:bg-[#5064F5]'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:border-slate-200 dark:hover:border-[#2C3A57] hover:bg-white dark:hover:bg-[#151E35] hover:text-slate-900 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-slate-50 dark:from-[#0B1222] to-transparent sm:hidden" />
      </div>
    </div>
  );
};
