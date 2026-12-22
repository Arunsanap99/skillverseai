import React from 'react';
import {
  LayoutDashboard,
  FolderOpen,
  PlaySquare,
  StickyNote,
  Layers,
  CalendarClock,
  BarChart3,
  Globe2,
  RefreshCw,
} from 'lucide-react';

export const STUDY_STUDIO_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'workspace', label: 'PDF Workspace', short: 'PDF', icon: FolderOpen },
  { id: 'videos', label: 'AI Video Teacher', short: 'AI Video', icon: PlaySquare },
  { id: 'notes', label: 'Smart Notes', short: 'Notes', icon: StickyNote },
  { id: 'quiz_flashcards', label: 'Quiz & Flashcards', short: 'Quiz & cards', icon: Layers },
  { id: 'planner', label: 'Study Planner', short: 'Planner', icon: CalendarClock },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'research', label: 'Deep Research', short: 'Research', icon: Globe2 },
];

export const StudyStudioTopNav = ({ activeView, onSelectView, onSync, syncing = false }) => {
  const activeTab = React.useRef(null);
  React.useLayoutEffect(() => {
    const tab = activeTab.current;
    if (!tab) return;
    const rail = tab.parentElement;
    const center = () => {
      const offset = tab.getBoundingClientRect().left - rail.getBoundingClientRect().left;
      rail.scrollLeft += offset + (tab.offsetWidth - rail.clientWidth) / 2;
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [activeView]);

  return (
    <div className="flex min-w-0 items-center justify-between gap-1 mb-3 sm:mb-5 border-b border-app-border">
      <nav aria-label="Study Studio navigation" className="flex min-w-0 items-center max-sm:snap-x max-sm:snap-mandatory sm:gap-4 min-[1500px]:gap-6 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STUDY_STUDIO_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              ref={active ? activeTab : null}
              type="button"
              aria-pressed={active}
              aria-label={tab.label}
              onClick={() => onSelectView(tab.id)}
              className={`inline-flex items-center justify-center max-sm:w-1/3 max-sm:snap-center max-sm:flex-col gap-1 sm:gap-1.5 h-12 border-b-2 text-[11px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'border-indigo-600 text-indigo-700 dark:border-indigo-300 dark:text-indigo-200 font-semibold'
                  : 'border-transparent text-app-muted hover:text-app-text hover:border-app-border'
              }`}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span className="sm:hidden">{tab.short || tab.label}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onSync}
        aria-label="Refresh Study Studio"
        disabled={syncing}
        className="inline-flex items-center justify-center gap-2 px-3 h-11 xl:h-9 border-l border-app-border xl:border-transparent text-[13px] font-medium text-app-muted hover:text-purple-primary hover:bg-app-hover cursor-pointer shrink-0"
      >
        <RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} />
        <span className="hidden sm:inline">{syncing ? 'Syncing' : 'Sync'}</span>
      </button>
    </div>
  );
};
