import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  Menu,
  X,
  Code2,
  BookOpen,
  Target,
  Briefcase,
  Wrench,
  Globe,
  School,
  Building2,
  Settings,
  HelpCircle,
  LayoutDashboard,
  Bell,
  Sparkles,
  FileText,
  Brain,
} from 'lucide-react';
import { UserMenu } from './UserMenu';
import { GlobalSearchModal } from './GlobalSearchModal';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useClickOutside } from '../../hooks/useClickOutside';

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/app/dashboard',
  },
  {
    id: 'placement-prep',
    label: 'Placement Prep',
    icon: Target,
    items: [
      {
        name: 'DSA Practice',
        path: '/app/learning/dsa-platform',
        icon: Code2,
      },
      {
        name: 'Aptitude Practice',
        path: '/app/placement/aptitude',
        icon: Brain,
      },
      {
        name: 'AI Interview Preparation',
        path: '/app/career/mock-interviews',
        icon: Target,
      },
    ],
  },
  {
    id: 'career',
    label: 'Career Hub',
    icon: Briefcase,
    items: [
      {
        name: 'Resume Builder',
        path: '/app/career/resume-builder',
        icon: FileText,
      },
      {
        name: 'Job Matching',
        path: '/app/career/job-matching',
        icon: Briefcase,
      },
      {
        name: 'Project Workspace',
        path: '/app/career/project-workspace',
        icon: Wrench,
      },
      {
        name: 'Portfolio Builder',
        path: '/app/career/portfolio-builder',
        icon: Globe,
      },
      {
        name: 'Career Advisor',
        path: '/app/learning/career-advisor',
        icon: Sparkles,
      },
    ],
  },
  {
    id: 'placement',
    label: 'Placements',
    icon: School,
    items: [
      {
        name: 'Campus Placement Drives',
        path: '/app/placement/dashboard',
        icon: School,
      },
      {
        name: 'Recruiter Portal',
        path: '/app/recruitment/recruiter-portal',
        icon: Building2,
      },
    ],
  },
  {
    id: 'study',
    label: 'Study Assistant',
    icon: BookOpen,
    path: '/app/learning/study-assistant',
  },
];

export const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef(null);

  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const closeTimeoutRef = useRef(null);

  useClickOutside(navRef, () => {
    setActiveDropdown(null);
  });

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    setActiveDropdown(null);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleMouseEnter = (id) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setActiveDropdown(id);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 120);
  };

  const isNavActive = (item) => {
    if (item.path) {
      return location.pathname === item.path || (item.path !== '/app/dashboard' && location.pathname.startsWith(item.path));
    }
    if (item.items) {
      return item.items.some(
        (sub) => location.pathname === sub.path || location.pathname.startsWith(`${sub.path}/`)
      );
    }
    return false;
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full h-14 bg-white/95 dark:bg-[#101628]/95 backdrop-blur-2xl border-b border-slate-200/90 dark:border-[#34435E] px-2 sm:px-6 flex items-center justify-between gap-1 text-slate-900 dark:text-[#EDEDED] select-none transition-colors shadow-2xs">
        {/* Left: Modern Tech Brand Identity */}
        <div className="flex items-center gap-2 sm:gap-6 min-w-0 shrink-0">
          <Link
            to="/app/dashboard"
            className="flex items-center gap-1.5 sm:gap-2.5 group focus:outline-none"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 flex items-center justify-center text-white shadow-[0_0_12px_rgba(99,102,241,0.35)] group-hover:scale-105 transition-transform duration-200 shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                SkillVerse
              </span>
              <span className="hidden min-[370px]:inline-block text-[10px] font-mono font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                AI
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Clean Desktop Navigation */}
        <nav ref={navRef} className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((nav) => {
            const isActive = isNavActive(nav);
            const isOpen = activeDropdown === nav.id;

            if (!nav.items) {
              return (
                <Link
                  key={nav.id}
                  to={nav.path}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-slate-100 dark:bg-white/[0.08] text-indigo-600 dark:text-white border border-slate-200/80 dark:border-[#34435E] shadow-2xs'
                      : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-[#23314D]'
                  }`}
                >
                  {nav.label}
                </Link>
              );
            }

            return (
              <div
                key={nav.id}
                className="relative"
                onMouseEnter={() => handleMouseEnter(nav.id)}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => setActiveDropdown(isOpen ? null : nav.id)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none cursor-pointer ${
                    isActive || isOpen
                      ? 'bg-slate-100 dark:bg-white/[0.08] text-indigo-600 dark:text-white border border-slate-200/80 dark:border-[#34435E] shadow-2xs'
                      : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-[#23314D]'
                  }`}
                >
                  <span>{nav.label}</span>
                  {nav.id !== 'placement-prep' && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                  )}
                </button>

                {/* Minimalist Dropdown Menu */}
                {isOpen && (
                  <div
                    className="absolute left-0 mt-1.5 w-56 rounded-xl border border-slate-200 dark:border-[#34435E] bg-white/95 dark:bg-[#161E32]/95 backdrop-blur-xl shadow-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
                    onMouseEnter={() => handleMouseEnter(nav.id)}
                    onMouseLeave={handleMouseLeave}
                  >
                    <div className="space-y-0.5">
                      {nav.items.map((sub) => {
                        const isSubActive =
                          location.pathname === sub.path || location.pathname.startsWith(`${sub.path}/`);
                        const SubIcon = sub.icon;
                        return (
                          <Link
                            key={sub.path}
                            to={sub.path}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-all ${
                              isSubActive
                                ? 'bg-indigo-500/10 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-semibold'
                                : 'text-slate-600 dark:text-[#B4BFD6] hover:bg-slate-100 dark:hover:bg-[#23314D] hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {SubIcon && (
                              <SubIcon className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                            )}
                            <span className="text-xs truncate">
                              {sub.name}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Section: Search Trigger, Theme Toggle, Notifications, User Menu */}
        <div className="flex items-center gap-0.5 sm:gap-2.5 shrink-0">
          {/* Quick Search Shortcut */}
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label="Search"
            className="flex items-center justify-center sm:justify-between w-8 h-8 sm:h-auto sm:w-44 md:w-52 px-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-slate-100/80 dark:bg-[#1B243C] hover:bg-slate-200/70 dark:hover:bg-[#23314D] border border-slate-200/90 dark:border-[#34435E] text-xs text-slate-500 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white transition-all group focus:outline-none cursor-pointer shadow-2xs shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-slate-900 dark:group-hover:text-white shrink-0 transition-colors" />
              <span className="hidden sm:inline truncate">Quick search...</span>
            </div>
            <kbd className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 border border-slate-300/60 dark:border-[#34435E]">
              ⌘K
            </kbd>
          </button>

          {/* Theme Toggle Button */}
          <ThemeToggle />

          {/* Clean Notification Bell Icon with Dot */}
          <Link
            to="/app/system/notifications"
            className="relative p-1.5 sm:p-2 rounded-xl text-slate-500 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#23314D] transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
          </Link>

          <div className="w-[1px] h-3.5 bg-slate-200 dark:bg-white/[0.1] mx-0.5 hidden sm:block" />

          {/* User Account Menu */}
          <UserMenu />

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Navigation Menu"
            className="lg:hidden p-1 sm:p-1.5 rounded-lg text-slate-500 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#23314D] transition-colors sm:ml-1 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Android Material 3 Mobile Navigation Sheet (Only below lg; desktop navbar untouched) */}
      {mobileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Android Navigation Drawer"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-[1060] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-t-[28px] sm:rounded-2xl bg-white dark:bg-[#101628] border-t sm:border border-[#DCE3EE] dark:border-[#34435E] shadow-2xl max-h-[85dvh] flex flex-col animate-in slide-in-from-bottom duration-200 pb-[env(safe-area-inset-bottom,0px)]"
            >
              {/* Drag Handle & Sheet Header */}
              <div className="pt-2.5 pb-3 px-5 border-b border-slate-100 dark:border-[#1E2942] flex items-center justify-between shrink-0">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Navigate SkillVerse
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-[#8B949E]">
                    Select a workspace or tool
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 rounded-full bg-slate-100 dark:bg-[#1B243C] text-slate-600 dark:text-[#B4BFD6] flex items-center justify-center active:scale-95 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {NAV_ITEMS.map((section) => (
                  <div
                    key={section.id}
                    className="rounded-2xl border border-[#DCE3EE] dark:border-[#29354D] bg-[#F8FAFC] dark:bg-[#161E32] p-3 space-y-1.5"
                  >
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-[#8B949E] font-semibold block px-2">
                      {section.label}
                    </span>

                    {section.items ? (
                      <div className="space-y-1">
                        {section.items.map((sub) => {
                          const SubIcon = sub.icon;
                          const isActive = location.pathname.startsWith(sub.path);
                          return (
                            <Link
                              key={sub.path}
                              to={sub.path}
                              onClick={() => setMobileMenuOpen(false)}
                              className={`flex items-center gap-3 px-3 min-h-[46px] rounded-xl text-xs font-semibold transition-all active:scale-[0.99] ${
                                isActive
                                  ? 'bg-[#5064F5]/14 text-[#5064F5] dark:text-[#849BFF]'
                                  : 'text-slate-700 dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#23314D]'
                              }`}
                            >
                              {SubIcon && (
                                <span
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                    isActive
                                      ? 'bg-[#5064F5] text-white'
                                      : 'bg-white dark:bg-[#101628] text-slate-500 dark:text-[#94A3B8] border border-slate-200/80 dark:border-[#303C50]'
                                  }`}
                                >
                                  <SubIcon className="w-4 h-4" />
                                </span>
                              )}
                              <span className="truncate">{sub.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    ) : (
                      (() => {
                        const SectionIcon = section.icon;
                        const isActive = location.pathname.startsWith(section.path);
                        return (
                          <Link
                            to={section.path}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`flex items-center gap-3 px-3 min-h-[46px] rounded-xl text-xs font-semibold transition-all active:scale-[0.99] ${
                              isActive
                                ? 'bg-[#5064F5]/14 text-[#5064F5] dark:text-[#849BFF]'
                                : 'text-slate-700 dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#23314D]'
                            }`}
                          >
                            {SectionIcon && (
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  isActive
                                    ? 'bg-[#5064F5] text-white'
                                    : 'bg-white dark:bg-[#101628] text-slate-500 dark:text-[#94A3B8] border border-slate-200/80 dark:border-[#303C50]'
                                }`}
                              >
                                <SectionIcon className="w-4 h-4" />
                              </span>
                            )}
                            <span>{section.label}</span>
                          </Link>
                        );
                      })()
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Global Command Palette Search Modal */}
      {searchModalOpen && (
        <GlobalSearchModal isOpen={searchModalOpen} onClose={() => setSearchModalOpen(false)} />
      )}
    </>
  );
};

export default Navbar;
