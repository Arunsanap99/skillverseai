import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Code2,
  FileText,
  Sparkles,
  LayoutGrid,
  X,
  Brain,
  Target,
  BookOpen,
  Briefcase,
  Wrench,
  Globe,
  School,
  Building2,
  Bell,
  User,
  Settings,
  HelpCircle,
  MessageCircle,
} from 'lucide-react';
import { cn } from '../../utils/cn';

const PRIMARY_TABS = [
  {
    id: 'home',
    label: 'Home',
    icon: LayoutDashboard,
    path: '/app/dashboard',
    match: (p) => p === '/app' || p === '/app/' || p.startsWith('/app/dashboard'),
  },
  {
    id: 'dsa',
    label: 'Practice',
    icon: Code2,
    path: '/app/learning/dsa-platform',
    match: (p) => p.startsWith('/app/learning/dsa-platform') || p.startsWith('/app/placement/aptitude'),
  },
  {
    id: 'resume',
    label: 'Resume',
    icon: FileText,
    path: '/app/career/resume-builder',
    match: (p) => p.startsWith('/app/career/resume-builder'),
  },
  {
    id: 'career',
    label: 'Career',
    icon: Sparkles,
    path: '/app/learning/career-advisor',
    match: (p) => p.startsWith('/app/learning/career-advisor') || p.startsWith('/app/career/job-matching'),
  },
];

const MORE_APPS = [
  { name: 'Aptitude Tests', desc: '105+ topics', path: '/app/placement/aptitude', icon: Brain },
  { name: 'Mock Interviews', desc: 'AI live rooms', path: '/app/career/mock-interviews', icon: Target },
  { name: 'SkillVerse Speak', desc: 'English speaking AI', path: '/app/learning/communication-coach', icon: MessageCircle },
  { name: 'Study Assistant', desc: 'PDF Q&A & notes', path: '/app/learning/study-assistant', icon: BookOpen },
  { name: 'Job Matching', desc: 'Role fit radar', path: '/app/career/job-matching', icon: Briefcase },
  { name: 'Projects', desc: 'Guided builds', path: '/app/career/project-workspace', icon: Wrench },
  { name: 'Portfolio', desc: 'Public showcase', path: '/app/career/portfolio-builder', icon: Globe },
  { name: 'Recruitment', desc: 'Live ATS jobs', path: '/app/recruitment', icon: Briefcase },
  { name: 'Recruiters', desc: 'Talent pipeline', path: '/app/recruitment/recruiter-portal', icon: Building2 },
  { name: 'Notifications', desc: 'Updates & alerts', path: '/app/system/notifications', icon: Bell },
  { name: 'Student Profile', desc: 'Skills & goals', path: '/app/learning/student-profile', icon: User },
  { name: 'Settings', desc: 'Theme & prefs', path: '/app/system/settings', icon: Settings },
  { name: 'Help & Support', desc: 'Guides & FAQ', path: '/app/system/help', icon: HelpCircle },
];

/**
 * Android Material 3 Bottom Navigation Bar + "More Apps" Modal Sheet.
 * Strictly visible below `lg` (< 1024px) and hidden inside immersive fullscreen editors.
 * Zero visual footprint on desktop viewports.
 */
export const AndroidBottomNav = ({ hidden = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [sheetOpen, setSheetOpen] = useState(false);

  const isActivePrimary = PRIMARY_TABS.some((t) => t.match(location.pathname));

  useEffect(() => {
    setSheetOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.dataset.androidBottomNav = hidden ? 'false' : 'true';
    return () => {
      delete document.body.dataset.androidBottomNav;
    };
  }, [hidden]);

  if (hidden) return null;

  return (
    <>
      <nav
        aria-label="Android Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 no-print print:hidden bg-white/95 dark:bg-[#101628]/95 backdrop-blur-md border-t border-[#DCE3EE] dark:border-[#34435E] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="grid grid-cols-5 h-16 px-1.5 items-center max-w-xl mx-auto">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.match(location.pathname);

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.path)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center justify-center gap-1 h-full cursor-pointer select-none active:scale-95 transition-transform focus:outline-none"
              >
                <span
                  className={cn(
                    'flex items-center justify-center w-14 h-7 rounded-full transition-all duration-150',
                    active
                      ? 'bg-[#5064F5]/16 dark:bg-[#748BFF]/22 text-[#5064F5] dark:text-[#93A3FF]'
                      : 'text-[#64748B] dark:text-[#9AA8C2]'
                  )}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 2} />
                </span>
                <span
                  className={cn(
                    'text-[11px] leading-none tracking-tight',
                    active
                      ? 'font-bold text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'font-medium text-[#64748B] dark:text-[#9AA8C2]'
                  )}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSheetOpen((prev) => !prev)}
            aria-expanded={sheetOpen}
            aria-label="Open all apps drawer"
            className="flex flex-col items-center justify-center gap-1 h-full cursor-pointer select-none active:scale-95 transition-transform focus:outline-none"
          >
            <span
              className={cn(
                'flex items-center justify-center w-14 h-7 rounded-full transition-all duration-150',
                sheetOpen || !isActivePrimary
                  ? 'bg-[#5064F5]/16 dark:bg-[#748BFF]/22 text-[#5064F5] dark:text-[#93A3FF]'
                  : 'text-[#64748B] dark:text-[#9AA8C2]'
              )}
            >
              <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={sheetOpen || !isActivePrimary ? 2.4 : 2} />
            </span>
            <span
              className={cn(
                'text-[11px] leading-none tracking-tight',
                sheetOpen || !isActivePrimary
                  ? 'font-bold text-[#0F172A] dark:text-[#F8FAFC]'
                  : 'font-medium text-[#64748B] dark:text-[#9AA8C2]'
              )}
            >
              More
            </span>
          </button>
        </div>
      </nav>

      {/* Material 3 Android App Launcher Bottom Sheet */}
      {sheetOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="All SkillVerse Workspaces"
            onClick={() => setSheetOpen(false)}
            className="lg:hidden fixed inset-0 z-[1050] bg-black/60 backdrop-blur-xs flex items-end justify-center animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-t-[28px] bg-white dark:bg-[#131B2E] border-t border-x border-[#DCE3EE] dark:border-[#34435E] shadow-2xl max-h-[82dvh] flex flex-col animate-in slide-in-from-bottom duration-200 pb-[env(safe-area-inset-bottom,0px)]"
            >
              {/* Material Drag Handle + Sheet Header */}
              <div className="pt-2.5 pb-3 px-5 border-b border-[#DCE3EE]/70 dark:border-[#303C50]/70 shrink-0">
                <div className="w-9 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mb-3" />
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Workspaces
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#A8B5CA]">
                      Jump directly to any SkillVerse module
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    aria-label="Close workspaces sheet"
                    className="w-10 h-10 rounded-full bg-slate-100 dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] flex items-center justify-center active:scale-95 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 2-Column Android Material Tonal Cards */}
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-2.5">
                {MORE_APPS.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname.startsWith(item.path);

                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        setSheetOpen(false);
                        navigate(item.path);
                      }}
                      className={cn(
                        'min-h-[64px] p-3 rounded-2xl border text-left flex items-center gap-3 transition-all active:scale-[0.98] cursor-pointer',
                        active
                          ? 'bg-[#5064F5]/12 border-[#5064F5]/45 text-[#0F172A] dark:text-white'
                          : 'bg-[#F8FAFC] dark:bg-[#1B2436] border-[#DCE3EE] dark:border-[#303C50] text-[#0F172A] dark:text-[#F8FAFC]'
                      )}
                    >
                      <span
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border',
                          active
                            ? 'bg-[#5064F5] border-[#5064F5] text-white'
                            : 'bg-white dark:bg-[#111A29] border-[#DCE3EE] dark:border-[#303C50] text-[#5064F5] dark:text-[#849BFF]'
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.name}</div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#A8B5CA] truncate">
                          {item.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default AndroidBottomNav;
