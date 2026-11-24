import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../config/navigation';
import { SidebarGroup } from './SidebarGroup';
import { BrandLogo } from '../common/BrandLogo';
import { useUIStore } from '../../stores/useUIStore';
import { cn } from '../../utils/cn';

export const Sidebar = () => {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();

  return (
    <aside
      aria-label="Sidebar Navigation"
      className={cn(
        'hidden md:flex flex-col h-screen sticky top-0 z-30 select-none flex-shrink-0 transition-all duration-300 ease-in-out border-r border-app-border bg-app-sidebar text-app-text',
        sidebarCollapsed ? 'w-[62px]' : 'w-[218px]'
      )}
    >
      {/* Brand Header — Clicking the SkillVerse Logo toggles Open & Close */}
      <div
        className={cn(
          'flex items-center h-[58px] border-b border-app-border flex-shrink-0 transition-all',
          sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'
        )}
      >
        <button
          type="button"
          onClick={toggleSidebar}
          title={sidebarCollapsed ? 'Click logo to open sidebar' : 'Click logo to close sidebar'}
          aria-label={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
          className={cn(
            'flex items-center overflow-hidden group py-1 text-left cursor-pointer rounded-xl transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-emerald-500/40',
            sidebarCollapsed ? 'justify-center w-full hover:scale-105' : 'w-full hover:opacity-95'
          )}
        >
          <BrandLogo size="sm" showText={!sidebarCollapsed} />
        </button>
      </div>

      {/* Navigation Links Scroll Container */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2.5">
        {NAVIGATION_GROUPS.map((group) => (
          <SidebarGroup
            key={group.id}
            group={group}
            collapsed={sidebarCollapsed}
          />
        ))}
      </div>

      {/* Footer / Collapse Toggle */}
      <div className="p-2 border-t border-app-border flex-shrink-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
          className="w-full flex items-center justify-center gap-1.5 p-1.5 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover text-[11px] font-medium transition-colors cursor-pointer"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
