/**
 * SkillVerse AI — Reusable Loading State Component
 *
 * Provides accessible, lightweight loading indicators and skeletons
 * for asynchronous data fetching and route chunk loading.
 */

import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export const LoadingState = ({
  message = 'Loading...',
  description,
  fullPage = false,
  className,
}) => {
  const content = (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center p-6 text-center space-y-3',
        className
      )}
    >
      <Loader2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-spin" />
      <div className="space-y-0.5">
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 tracking-tight">
          {message}
        </p>
        {description && (
          <p className="text-[11px] text-slate-400 dark:text-[#77869D] max-w-xs leading-normal">
            {description}
          </p>
        )}
      </div>
      <span className="sr-only">{message}</span>
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center w-full">
        {content}
      </div>
    );
  }

  return content;
};

export default LoadingState;
