import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Fixed 50% Editor + 50% Live Preview Workspace Split Layout.
 * Supports independent panel scrolling on desktop and Edit/Preview toggle on mobile.
 */
export const ResizableSplitPane = ({
  left,
  right,
  mobileView = 'editor',
  className = '',
}) => {
  return (
    <div
      className={cn(
        'flex-1 flex flex-col lg:flex-row gap-3 min-h-0 overflow-hidden relative print:overflow-visible print:h-auto print:block print:pb-0',
        className
      )}
    >
      {/* LEFT PANEL (Fixed 50% Desktop Width): Editor Workspace Card */}
      <div
        className={cn(
          'flex flex-col min-h-0 w-full lg:w-[50%] lg:shrink-0 min-w-0 rounded-lg bg-app-bg overflow-hidden no-print print:hidden',
          mobileView === 'editor' ? 'flex-1 lg:flex-none flex' : 'hidden lg:flex'
        )}
      >
        {left}
      </div>

      {/* RIGHT PANEL (Fixed 50% Desktop Width): Live A4 Preview Card */}
      <div
        className={cn(
          'flex flex-col min-h-0 flex-1 w-full lg:w-[50%] min-w-0 rounded-lg bg-white dark:bg-app-card overflow-hidden print:border-none print:rounded-none print:shadow-none print:h-auto print:overflow-visible print:block print:w-full',
          mobileView === 'preview' ? 'flex-1 lg:flex-none flex' : 'hidden lg:flex'
        )}
      >
        {right}
      </div>
    </div>
  );
};
