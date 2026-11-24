import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SidebarItem } from './SidebarItem';
import { cn } from '../../utils/cn';

export const SidebarGroup = ({
  group,
  collapsed,
  onNavigate,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="space-y-0.5">
      {!collapsed && (
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="w-full flex items-center justify-between px-2 py-0.5 text-[9px] font-bold tracking-wider text-app-muted/70 hover:text-app-text uppercase transition-colors select-none"
        >
          <span className="truncate">{group.title}</span>
          <ChevronDown
            className={cn(
              'w-2.5 h-2.5 transition-transform duration-150 flex-shrink-0 ml-1',
              !isExpanded && '-rotate-90'
            )}
          />
        </button>
      )}

      {collapsed && (
        <div className="my-1.5 mx-auto w-6 h-[1px] bg-app-border/60" />
      )}

      {(isExpanded || collapsed) && (
        <div className="space-y-0.5">
          {group.items.map((item) => (
            <SidebarItem
              key={item.id}
              item={item}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
};
