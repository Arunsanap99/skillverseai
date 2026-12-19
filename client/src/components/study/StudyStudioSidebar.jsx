import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  FolderKanban,
  Library,
  StickyNote,
  PlaySquare,
  HelpCircle,
  Layers,
  CalendarClock,
  BarChart3,
  Globe2,
  Presentation,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';

export const STUDY_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Core' },
  { id: 'subjects', label: 'My Subjects', icon: BookOpen, group: 'Core' },
  { id: 'workspaces', label: 'Workspaces', icon: FolderKanban, group: 'Core' },
  { id: 'library', label: 'Document Library', icon: Library, group: 'Core' },
  { id: 'notes', label: 'AI Notes', icon: StickyNote, group: 'AI Studio' },
  { id: 'videos', label: 'Video Learning', icon: PlaySquare, group: 'Learning' },
  { id: 'quizzes', label: 'Quiz Generator', icon: HelpCircle, group: 'Practice' },
  { id: 'flashcards', label: 'Flashcards', icon: Layers, group: 'Practice' },
  { id: 'analytics', label: 'Learning Analytics', icon: BarChart3, group: 'Insights' },
  { id: 'planner', label: 'Study Planner', icon: CalendarClock, group: 'AI Studio' },
  { id: 'research', label: 'Deep Research', icon: Globe2, group: 'AI Studio' },
  { id: 'whiteboard', label: 'AI Whiteboard Teacher', icon: Presentation, group: 'Learning' },
];

export const StudyStudioSidebar = ({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onToggleMobile,
}) => {
  const renderNavButton = (item, isMobile = false) => {
    const Icon = item.icon;
    const active = activeView === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectView(item.id);
          if (isMobile && onToggleMobile) onToggleMobile(false);
        }}
        title={collapsed && !isMobile ? item.label : undefined}
        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
          active
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'text-slate-600 dark:text-[#B4BFD6] hover:bg-slate-100 dark:hover:bg-[#161E32] hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
        </span>
        {(!collapsed || isMobile) && item.badge && (
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
              active ? 'bg-white/20 text-white' : 'bg-indigo-500/15 text-indigo-400'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Mobile Compact Header + Drawer Toggle */}
      <div className="lg:hidden flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-[#24324E]">
        <button
          type="button"
          onClick={() => onToggleMobile(true)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-xs font-semibold text-slate-800 dark:text-white cursor-pointer"
        >
          <Menu className="w-4 h-4 text-indigo-400" />
          <span>{STUDY_NAV_ITEMS.find((i) => i.id === activeView)?.label || 'Study Studio'}</span>
        </button>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {STUDY_NAV_ITEMS.slice(0, 6).map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-label={item.label}
                className={`p-2 rounded-xl border shrink-0 cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-[#11182B] text-slate-600 dark:text-[#B4BFD6] border-slate-200 dark:border-[#24324E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => onToggleMobile(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#0D1323] border-r border-slate-200 dark:border-[#24324E] p-4 flex flex-col gap-2 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#24324E]">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Study Studio Menu</span>
              <button
                type="button"
                onClick={() => onToggleMobile(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1 py-2">{STUDY_NAV_ITEMS.map((item) => renderNavButton(item, true))}</div>
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 rounded-2xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-3 transition-all duration-200 self-start sticky top-20 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="flex items-center justify-between px-1 pb-2.5 mb-2 border-b border-slate-100 dark:border-[#24324E]">
          {!collapsed && (
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8]">
              Study Studio
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand Study Studio sidebar' : 'Collapse Study Studio sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-100 dark:hover:bg-[#161E32] cursor-pointer ml-auto"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="space-y-1">{STUDY_NAV_ITEMS.map((item) => renderNavButton(item, false))}</nav>
      </aside>
    </>
  );
};
