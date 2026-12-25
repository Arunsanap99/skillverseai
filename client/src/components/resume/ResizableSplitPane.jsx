import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Fixed 40% Editor + 60% Live Preview Workspace Split Layout.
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
        'flex-1 flex flex-col lg:flex-row gap-0 min-h-0 overflow-hidden relative border-t border-[#DCE3EE] dark:border-[#303C50] print:border-none print:overflow-visible print:h-auto print:block print:pb-0',
        className
      )}
    >
      {/* LEFT PANEL (Fixed 40% Desktop Width): Flat Card-Free Editor Workspace */}
      <div
        className={cn(
          'flex flex-col min-h-0 w-full lg:w-[40%] lg:shrink-0 bg-white dark:bg-[#111524] lg:border-r border-[#DCE3EE] dark:border-[#303C50] overflow-hidden no-print print:hidden',
          mobileView === 'editor' ? 'flex-1 lg:flex-none flex' : 'hidden lg:flex'
        )}
      >
        {left}
      </div>

      {/* RIGHT PANEL (Fixed 60% Desktop Width): Flat Live Preview Workspace */}
      <div
        className={cn(
          'flex flex-col min-h-0 flex-1 w-full lg:w-[60%] bg-slate-100/80 dark:bg-[#0C101C] overflow-hidden print:border-none print:rounded-none print:shadow-none print:h-auto print:overflow-visible print:block print:w-full',
          mobileView === 'preview' ? 'flex-1 lg:flex-none flex' : 'hidden lg:flex'
        )}
      >
        {right}
      </div>
    </div>
  );
};
