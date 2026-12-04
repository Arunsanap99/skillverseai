/**
 * SkillVerse AI — Reusable Empty State Component
 *
 * Provides a standardized empty-state container across lists, search queries,
 * tables, and workspaces with consistent typography and call-to-actions.
 */

import React from 'react';
import { Inbox, Plus } from 'lucide-react';
import { cn } from '../../utils/cn';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No items found',
  description = 'There are no items to display at this time.',
  action,
  actionLabel,
  onAction,
  className,
}) => {
  return (
    <div
      className={cn(
        'rounded-xl border border-dashed border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/40 dark:bg-[#1B2436] p-8 text-center space-y-3.5 max-w-md mx-auto',
        className
      )}
    >
      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-[#1B2436] text-slate-500 dark:text-[#B4BFD6] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center mx-auto shadow-2xs">
        <Icon className="w-5 h-5" />
      </div>

      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6] leading-relaxed font-normal">
            {description}
          </p>
        )}
      </div>

      {(action || (actionLabel && onAction)) && (
        <div className="pt-1">
          {action ? (
            action
          ) : (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
