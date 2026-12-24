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
  MessageCircle,
} from 'lucide-react';
import { UserMenu } from './UserMenu';
import { GlobalSearchModal } from './GlobalSearchModal';
import { ThemeToggle } from '../ui/ThemeToggle';
import { BrandLogo } from '../common/BrandLogo';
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
        desc: 'Algorithms & Data Structures',
        badge: '120+ sets',
        path: '/app/learning/dsa-platform',
        icon: Code2,
        tile: 'from-sky-50 to-blue-100/80 border-sky-200/90 text-sky-600 dark:from-sky-500/25 dark:to-blue-600/20 dark:border-sky-400/35 dark:text-sky-400 dark:shadow-[0_0_16px_rgba(56,189,248,0.18)]',
      },
      {
        name: 'Aptitude Practice',
        desc: 'Quant, Logical & Verbal',
        badge: '315 tests',
        path: '/app/placement/aptitude',
        icon: Brain,
        tile: 'from-orange-50 via-fuchsia-50 to-purple-100/80 border-orange-200/90 text-orange-600 dark:from-orange-500/25 dark:via-fuchsia-500/20 dark:to-purple-600/20 dark:border-orange-400/35 dark:text-orange-300 dark:shadow-[0_0_16px_rgba(251,146,60,0.2)]',
      },
      {
        name: 'AI Interview Preparation',
        desc: 'Mock Interviews & Feedback',
        path: '/app/career/mock-interviews',
        icon: Target,
        tile: 'from-teal-50 to-emerald-100/80 border-teal-200/90 text-teal-600 dark:from-teal-500/25 dark:to-emerald-600/20 dark:border-teal-400/35 dark:text-teal-300 dark:shadow-[0_0_16px_rgba(45,212,191,0.18)]',
      },
      {
        name: 'Communication Coach',
        desc: 'Speech & Soft Skills',
        path: '/app/learning/communication-coach',
        icon: MessageCircle,
        tile: 'from-pink-50 to-rose-100/80 border-pink-200/90 text-pink-600 dark:from-pink-500/25 dark:to-rose-600/20 dark:border-pink-400/35 dark:text-pink-300 dark:shadow-[0_0_16px_rgba(244,114,182,0.18)]',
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
        desc: 'AI Resume Builder & Review',
        badge: 'AI-Powered',
        path: '/app/career/resume-builder',
        icon: FileText,
        tile: 'from-rose-50 to-red-100/80 border-rose-200/90 text-rose-600 dark:from-rose-500/25 dark:to-red-600/20 dark:border-rose-400/35 dark:text-rose-300 dark:shadow-[0_0_16px_rgba(251,113,133,0.18)]',
      },
      {
        name: 'Job Matching',
        desc: 'Tailored Job Openings',
        badge: '15+ Jobs',
        path: '/app/career/job-matching',
        icon: Briefcase,
        tile: 'from-blue-50 to-indigo-100/80 border-blue-200/90 text-blue-600 dark:from-blue-500/25 dark:to-indigo-600/20 dark:border-blue-400/35 dark:text-blue-300 dark:shadow-[0_0_16px_rgba(96,165,250,0.18)]',
      },
      {
        name: 'Project Workspace',
        desc: 'Coming Soon',
        path: '/app/career/project-workspace',
        icon: Wrench,
        tile: 'from-amber-50 to-orange-100/80 border-amber-200/90 text-amber-600 dark:from-amber-500/25 dark:to-orange-600/20 dark:border-amber-400/35 dark:text-amber-300 dark:shadow-[0_0_16px_rgba(251,191,36,0.18)]',
      },
      {
        name: 'Portfolio Builder',
        desc: 'Coming Soon',
        path: '/app/career/portfolio-builder',
        icon: Globe,
        tile: 'from-indigo-50 to-indigo-100 border-indigo-200 text-indigo-600 dark:from-indigo-500/20 dark:to-indigo-500/10 dark:border-indigo-400/30 dark:text-indigo-300',
      },
      {
        name: 'Career Advisor',
        desc: 'AI Path & Milestones',
        badge: 'Active Goal',
        path: '/app/learning/career-advisor',
        icon: Sparkles,
        tile: 'from-violet-50 to-indigo-100/80 border-violet-200/90 text-violet-600 dark:from-violet-500/30 dark:to-indigo-600/25 dark:border-violet-400/45 dark:text-violet-300 dark:shadow-[0_0_18px_rgba(167,139,250,0.25)]',
      },
    ],
  },
  {
    id: 'jobs',
    label: 'Jobs',
    icon: Briefcase,
    path: '/app/recruitment',
  },
  {
    id: 'study',
    label: 'Study Studio',
    icon: BookOpen,
    path: '/app/learning/study-assistant',
  },
];

export const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const closeTimeoutRef = useRef(null);

  const navRef = useClickOutside(() => {
    setActiveDropdown(null);
  });

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveDropdown(null);
        setMobileMenuOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') {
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
    if (!window.matchMedia('(hover: hover)').matches) return;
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
      <header className="w-full h-14 lg:h-[66px] bg-app-navbar backdrop-blur-lg border-b border-app-border px-2 sm:px-5 lg:px-7 xl:px-10 flex items-center justify-between gap-2 lg:gap-6 text-app-text select-none">
        <Link to="/app/dashboard" aria-label="SkillVerse AI dashboard" className="flex items-center shrink-0">
          <BrandLogo size="nav" />
        </Link>

        {/* Desktop navigation */}
        <nav ref={navRef} aria-label="Main navigation" className="hidden lg:flex items-center gap-3 xl:gap-6">
          {NAV_ITEMS.map((nav) => {
            const isActive = isNavActive(nav);
            const isOpen = activeDropdown === nav.id;

            if (!nav.items) {
              return (
                <Link
                  key={nav.id}
                  aria-current={isActive ? 'page' : undefined}
                  to={nav.path}
                  className={`relative px-2.5 lg:px-3 xl:px-3.5 h-14 lg:h-[66px] inline-flex items-center text-[13px] lg:text-[14.5px] xl:text-[15px] font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-purple-primary after:absolute after:bottom-0 after:inset-x-2 after:h-0.5 after:rounded-full after:bg-purple-primary'
                      : 'text-app-muted hover:text-app-text'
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
                  aria-expanded={isOpen}
                  onClick={(event) => {
                    if (event.detail === 0 || !window.matchMedia('(hover: hover)').matches) {
                      setActiveDropdown(isOpen ? null : nav.id);
                    } else {
                      handleMouseEnter(nav.id);
                    }
                  }}
                  className={`gap-1.5 relative px-2.5 lg:px-3 xl:px-3.5 h-14 lg:h-[66px] inline-flex items-center text-[13px] lg:text-[14.5px] xl:text-[15px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'text-purple-primary after:absolute after:bottom-0 after:inset-x-2 after:h-0.5 after:rounded-full after:bg-purple-primary'
                      : isOpen ? 'text-purple-primary' : 'text-app-muted hover:text-app-text'
                  }`}
                >
                  <span>{nav.label}</span>
                  <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'
                      }`}
                  />
                </button>

                {/* Rich Dropdown Menu */}
                {isOpen && (
                  <div
                    className="absolute left-0 mt-1.5 w-[332px] rounded-2xl border border-slate-200/90 dark:border-white/[0.1] bg-white/95 dark:bg-[#0E1324]/95 backdrop-blur-xl shadow-2xl shadow-slate-950/15 dark:shadow-black/60 p-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                    onMouseEnter={() => handleMouseEnter(nav.id)}
                    onMouseLeave={handleMouseLeave}
                  >
                    <div className="space-y-1">
                      {nav.items.map((sub) => {
                        const isSubActive =
                          location.pathname === sub.path || location.pathname.startsWith(`${sub.path}/`);
                        const SubIcon = sub.icon;
                        return (
                          <Link
                            key={sub.path}
                            to={sub.path}
                            className={`group relative flex items-center gap-3 px-2.5 py-2.5 rounded-xl border text-left transition-all ${
                              isSubActive
                                ? 'bg-indigo-50/90 dark:bg-[#1E2547]/90 border-indigo-300/60 dark:border-indigo-400/35 shadow-[0_0_20px_rgba(99,102,241,0.12)]'
                                : 'border-transparent hover:bg-slate-100/90 dark:hover:bg-white/[0.05] hover:border-slate-200/60 dark:hover:border-white/[0.08]'
                            }`}
                          >
                            {isSubActive && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-indigo-500 dark:bg-indigo-400"
                              />
                            )}
                            {SubIcon && (
                              <div
                                className={`w-10 h-10 rounded-xl border bg-gradient-to-br flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.04] ${
                                  sub.tile || 'from-indigo-500/20 to-purple-500/15 border-indigo-400/30 text-indigo-400'
                                }`}
                              >
                                <SubIcon className="w-[18px] h-[18px]" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <span
                                className={`block text-[13.5px] font-semibold leading-tight truncate ${
                                  isSubActive
                                    ? 'text-indigo-700 dark:text-white'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {sub.name}
                              </span>
                              {sub.desc && (
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                                    {sub.desc}
                                  </span>
                                  {sub.badge && (
                                    <span
                                      className={`inline-flex items-center px-1.5 py-[1px] rounded-md text-[10px] font-medium border shrink-0 ${
                                        isSubActive
                                          ? 'bg-indigo-500/15 dark:bg-indigo-400/15 border-indigo-400/30 text-indigo-700 dark:text-indigo-200'
                                          : 'bg-slate-100 dark:bg-white/[0.06] border-slate-200/80 dark:border-white/[0.1] text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      {sub.badge}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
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
        <div className="flex items-center gap-0.5 max-[339px]:gap-0 sm:gap-1.5 shrink-0">
          <div id="mobile-skillio" className="empty:hidden lg:hidden" />
          {/* Quick Search Shortcut */}
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label="Search"
            className="flex items-center justify-center gap-3 w-9 h-9 rounded-lg text-[13px] text-app-muted hover:bg-app-hover hover:text-app-text transition-colors min-[1200px]:w-44 min-[1200px]:px-3 min-[1200px]:justify-between min-[1200px]:bg-app-input min-[1200px]:border min-[1200px]:border-app-border"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4" />
              <span className="hidden min-[1200px]:inline">Search</span>
            </div>
            <kbd className="hidden min-[1200px]:inline-block text-[11px] font-sans px-1.5 py-0.5 rounded bg-app-card border border-app-border">
              {/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
            </kbd>
          </button>

          {/* Theme Toggle Button */}
          <ThemeToggle className="max-[389px]:hidden" />

          {/* Clean Notification Bell Icon with Dot */}
          <Link
            to="/app/system/notifications"
            className="relative w-9 h-9 flex items-center justify-center rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
          </Link>

          <div className="w-[1px] h-3.5 bg-slate-200 dark:bg-white/[0.1] mx-0.5 hidden sm:block" />

          {/* User Account Menu */}
          <UserMenu />

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Navigation Menu"
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#23314D] transition-colors sm:ml-1 cursor-pointer"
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
