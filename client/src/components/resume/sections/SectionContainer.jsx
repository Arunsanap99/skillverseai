import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Trash2,
  ChevronDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { cn } from '../../../utils/cn';

/**
 * SectionContainer: Structured, clearly-bordered card container for Resume Builder sections.
 * Displays section icon, title, item count badge, subtitle, and action controls (Reorder, Visibility, Collapse).
 */
export const SectionContainer = ({
  id,
  title,
  subtitle,
  icon: Icon,
  count,
  isVisible = true,
  defaultOpen = false,
  onToggleVisibility,
  onDeleteCustom,
  onMoveUp,
  onMoveDown,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  useEffect(() => {
    const handleOpenEvent = (e) => {
      if (e.detail?.id === id) {
        setIsOpen(true);
      }
    };
    const handleExpandAll = () => setIsOpen(true);
    const handleCollapseAll = () => setIsOpen(false);

    window.addEventListener('open-resume-section', handleOpenEvent);
    window.addEventListener('expand-all-resume-sections', handleExpandAll);
    window.addEventListener('collapse-all-resume-sections', handleCollapseAll);

    return () => {
      window.removeEventListener('open-resume-section', handleOpenEvent);
      window.removeEventListener('expand-all-resume-sections', handleExpandAll);
      window.removeEventListener('collapse-all-resume-sections', handleCollapseAll);
    };
  }, [id]);

  const handleCardClick = () => {
    setIsOpen((prev) => !prev);
  };

  const handleCardDoubleClick = (e) => {
    e.stopPropagation();
    setIsOpen(false);
  };

  return (
    <section
      id={`section-${id}`}
      className={cn(
        'rounded-xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0D111C] shadow-xs hover:border-slate-400/90 dark:hover:border-white/[0.25] transition-all overflow-hidden group',
        !isVisible && 'opacity-65',
        isOpen && 'border-slate-400 dark:border-white/[0.22] shadow-sm'
      )}
    >
      {/* Card Header: Accessible Click/Key to Toggle */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        aria-controls={`section-body-${id}`}
        onClick={handleCardClick}
        onDoubleClick={handleCardDoubleClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick();
          }
        }}
        className={cn(
          'px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30',
          isOpen
            ? 'bg-slate-50/60 dark:bg-white/[0.02]'
            : 'hover:bg-slate-50/70 dark:hover:bg-white/[0.03]'
        )}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {Icon && (
            <div
              className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors border shadow-2xs',
                isOpen
                  ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-500/30'
                  : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/[0.1]'
              )}
            >
              <Icon className="w-4 h-4" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {title}
              </h2>
              {count !== undefined && count > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/[0.1]">
                  {count} {count === 1 ? 'item' : 'items'}
                </span>
              )}
              {!isVisible && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 font-semibold rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                  <EyeOff className="w-3 h-3" />
                  <span>Hidden</span>
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs mt-0.5 truncate max-w-sm sm:max-w-md font-normal text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div
          className="flex items-center gap-1.5 flex-shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Reorder Buttons: Move Up / Down */}
          {(onMoveUp || onMoveDown) && (
            <div className="flex items-center p-0.5 mr-0.5 rounded-lg bg-slate-100/90 dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/[0.1]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onMoveUp) onMoveUp();
                }}
                disabled={!onMoveUp}
                aria-label="Move section up"
                title="Move section up in resume"
                className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.1] disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onMoveDown) onMoveDown();
                }}
                disabled={!onMoveDown}
                aria-label="Move section down"
                title="Move section down in resume"
                className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.1] disabled:opacity-25 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {onToggleVisibility && (
            <button
              type="button"
              onClick={onToggleVisibility}
              aria-label={isVisible ? 'Hide section from resume' : 'Show section on resume'}
              title={isVisible ? 'Hide section from resume' : 'Show section on resume'}
              className="p-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              {isVisible ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-amber-500" />
              )}
            </button>
          )}

          {onDeleteCustom && (
            <button
              type="button"
              onClick={onDeleteCustom}
              aria-label="Delete section"
              title="Delete section"
              className="p-1.5 rounded-lg border border-rose-200/80 dark:border-rose-500/20 text-rose-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Expand/Collapse Chevron Indicator */}
          <button
            type="button"
            onClick={handleCardClick}
            aria-label={isOpen ? 'Collapse section' : 'Expand section'}
            title={isOpen ? 'Collapse section' : 'Expand section'}
            className="p-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10 transition-all cursor-pointer"
          >
            <ChevronDown
              className={cn(
                'w-4 h-4 transition-transform duration-200',
                isOpen ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
              )}
            />
          </button>
        </div>
      </div>

      {/* Card Body Content */}
      {isOpen && (
        <div
          id={`section-body-${id}`}
          className="px-4 py-4 sm:px-5 sm:py-5 border-t border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#0D111C] animate-in fade-in duration-150"
        >
          {children}
        </div>
      )}
    </section>
  );
};
