import React from 'react';
import { X } from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../config/navigation';
import { SidebarGroup } from './SidebarGroup';
import { BrandLogo } from '../common/BrandLogo';
import { useUIStore } from '../../stores/useUIStore';

export const MobileSidebar = () => {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUIStore();

  if (!mobileSidebarOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Navigation"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
      onClick={() => setMobileSidebarOpen(false)}
    >
      <div
        className="w-[240px] h-full bg-app-sidebar border-r border-app-border text-app-text shadow-2xl flex flex-col animate-in slide-in-from-left duration-250"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Brand Header — Clicking the logo closes the mobile drawer */}
        <div className="flex items-center justify-between px-3 h-[58px] border-b border-app-border flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            title="Click logo to close"
            className="flex items-center text-left cursor-pointer focus:outline-none"
          >
            <BrandLogo size="sm" showText={true} />
          </button>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close Mobile Sidebar"
            className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Group List */}
        <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2.5">
          {NAVIGATION_GROUPS.map((group) => (
            <SidebarGroup
              key={group.id}
              group={group}
              collapsed={false}
              onNavigate={() => setMobileSidebarOpen(false)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
