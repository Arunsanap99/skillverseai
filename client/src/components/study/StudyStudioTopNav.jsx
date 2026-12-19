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
  { id: 'workspace', label: 'PDF Workspace', icon: FolderOpen },
  { id: 'videos', label: 'AI Video Teacher', icon: PlaySquare },
  { id: 'notes', label: 'Smart Notes', icon: StickyNote },
  { id: 'quiz_flashcards', label: 'Quiz & Flashcards', icon: Layers },
  { id: 'planner', label: 'Study Planner', icon: CalendarClock },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'research', label: 'Deep Research', icon: Globe2 },
];

export const StudyStudioTopNav = ({ activeView, onSelectView, onSync, syncing = false }) => {
  return (
    <div className="flex items-center justify-between gap-3 mb-5 xl:border-b xl:border-app-border">
      <select
        aria-label="Study Studio view"
        value={activeView}
        onChange={(event) => onSelectView(event.target.value)}
        className="xl:hidden min-w-0 flex-1 h-11 px-3 rounded-lg border border-app-border text-sm font-medium bg-app-card text-app-text"
      >
        {STUDY_STUDIO_TABS.map((tab) => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
      </select>
      <nav aria-label="Study Studio navigation" className="hidden xl:flex items-center gap-4 min-[1500px]:gap-6">
        {STUDY_STUDIO_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectView(tab.id)}
              className={`inline-flex items-center gap-2 h-12 border-b-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'border-purple-primary text-purple-primary font-semibold'
                  : 'border-transparent text-app-muted hover:text-app-text hover:border-app-border'
              }`}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onSync}
        aria-label="Refresh Study Studio"
        disabled={syncing}
        className="inline-flex items-center gap-2 px-3 h-11 xl:h-9 rounded-lg border border-app-border xl:border-transparent bg-app-card xl:bg-transparent text-[13px] font-medium text-app-muted hover:text-purple-primary hover:bg-app-hover cursor-pointer shrink-0"
      >
        <RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} />
        <span>{syncing ? 'Syncing' : 'Sync'}</span>
      </button>
    </div>
  );
};
