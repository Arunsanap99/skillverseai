import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  BarChart3,
  Briefcase,
  Building2,
  Radar,
  Plug,
  History,
  Tag,
  Database,
  Brain,
  Server,
  Search,
  Sun,
  Moon,
  RefreshCw,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../stores/useAuthStore';

export function AdminShell({
  mode = 'recruitment',
  activeTab,
  onTabChange,
  title,
  subtitle,
  breadcrumbs = [],
  headerActions,
  searchValue = '',
  onSearchChange,
  loading = false,
  onRefresh,
  lastUpdated = null,
  syncError = '',
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const { user } = useAuthStore();
  const location = useLocation();

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const isRecruitmentRoute = location.pathname.startsWith('/admin/recruitment');

  const workspaceItems = [
    { id: 'overview', label: 'Project Overview', icon: LayoutDashboard, href: '/admin' },
    { id: 'users', label: 'Users & Roles', icon: Users, href: isRecruitmentRoute ? null : '/admin?tab=users' },
    { id: 'knowledge', label: 'Knowledge & AI', icon: Database, href: '/admin?tab=knowledge' },
    { id: 'aptitude', label: 'Aptitude & Placement', icon: Brain, href: '/admin?tab=aptitude' },
    { id: 'system', label: 'System & Security', icon: Server, href: '/admin?tab=system' },
  ];

  const recruitmentItems = [
    { id: 'dashboard', label: 'Recruitment Overview', icon: BarChart3, href: isRecruitmentRoute ? null : '/admin/recruitment' },
    { id: 'scanner', label: 'Global Scanner', icon: Radar, href: isRecruitmentRoute ? null : '/admin/recruitment?tab=scanner' },
    { id: 'companies', label: 'Companies (A–Z)', icon: Building2, href: isRecruitmentRoute ? null : '/admin/recruitment?tab=companies' },
    { id: 'jobs', label: 'Job Management', icon: Briefcase, href: isRecruitmentRoute ? null : '/admin/recruitment?tab=jobs' },
    { id: 'sources', label: 'Sources & ATS', icon: Plug, href: isRecruitmentRoute ? null : '/admin/recruitment?tab=sources' },
    { id: 'automation', label: 'Automation & Logs', icon: History, href: isRecruitmentRoute ? null : '/admin/recruitment?tab=automation' },
  ];

  const systemItems = [
    { id: 'pricing', label: 'Billing & Coupons', icon: Tag, href: isRecruitmentRoute ? null : '/admin/recruitment?tab=pricing' },
  ];

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const isActive =
      (mode === 'recruitment' && isRecruitmentRoute && activeTab === item.id) ||
      (mode === 'project' && !isRecruitmentRoute && activeTab === item.id);

    const classes = `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25 dark:bg-[#5064F5]'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C] hover:text-slate-900 dark:hover:text-white'
    }`;

    if (item.href) {
      return (
        <Link
          key={item.id}
          to={item.href}
          onClick={() => setSidebarOpen(false)}
          className={classes}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </Link>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onTabChange?.(item.id);
          setSidebarOpen(false);
        }}
        className={classes}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-[#F4F6FC]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Centralized Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 h-dvh lg:sticky lg:top-0 lg:h-screen shrink-0 bg-white dark:bg-[#11192E] border-r border-slate-200 dark:border-[#24324D] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-4 border-b border-slate-200 dark:border-[#24324D] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight truncate">SkillVerse AI</span>
                <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[9px] font-semibold uppercase">
                  Admin
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Platform Control Center</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Workspace
            </p>
            {workspaceItems.map(renderNavItem)}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Recruitment
            </p>
            {recruitmentItems.map(renderNavItem)}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              System
            </p>
            {systemItems.map(renderNavItem)}
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-[#24324D] shrink-0">
          <Link to="/app/recruitment">
            <Button variant="outline" size="sm" className="w-full justify-center gap-1.5 text-xs h-8">
              <ArrowLeft className="w-3.5 h-3.5" /> Student Portal
            </Button>
          </Link>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-[#11192E]/95 backdrop-blur border-b border-slate-200 dark:border-[#24324D] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-[#24324D]"
              aria-label="Open sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search companies, jobs, users..."
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="h-8 w-8 p-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            {lastUpdated && (
              <span
                title={`Last synced at ${new Date(lastUpdated).toLocaleTimeString()}`}
                className={`hidden md:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border text-[11px] font-medium tabular-nums ${
                  syncError
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    syncError ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'
                  }`}
                />
                <span>
                  {syncError ? 'Degraded' : 'Live'} ·{' '}
                  {new Date(lastUpdated).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </span>
            )}
            {onRefresh && (
              <Button variant="outline" size="sm" onClick={onRefresh} className="h-8 gap-1.5 text-xs">
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
            )}
            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-[#24324D]">
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                {(user?.displayName || user?.email || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold truncate max-w-[110px]">
                  {user?.displayName || user?.email?.split('@')[0] || 'Admin'}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Administrator</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
          {(title || breadcrumbs.length > 0) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                {breadcrumbs.length > 0 && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    {breadcrumbs.join('  ›  ')}
                  </p>
                )}
                {title && <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{title}</h1>}
                {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
              </div>
              {headerActions && <div className="flex flex-wrap items-center gap-2 shrink-0">{headerActions}</div>}
            </div>
          )}

          {/* Mobile search input */}
          {onSearchChange && (
            <div className="relative sm:hidden">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search companies, jobs, users..."
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* Mobile quick tab switcher (horizontal scroll) */}
          {mode === 'project' && onTabChange && (
            <div
              role="tablist"
              aria-label="Admin sections"
              className="lg:hidden -mx-4 px-4 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {workspaceItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange(item.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-[#11192E] border border-slate-200 dark:border-[#24324D] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}

          {syncError && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200"
            >
              <span>{syncError}</span>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="font-semibold underline hover:no-underline cursor-pointer"
                >
                  Retry now
                </button>
              )}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
