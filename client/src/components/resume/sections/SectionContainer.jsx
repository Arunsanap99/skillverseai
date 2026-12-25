import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Trash2,
  ChevronDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { useResumeStore } from '../../../stores/useResumeStore';
import { cn } from '../../../utils/cn';

/**
 * SectionContainer: Clean, flat, card-free section layout for the Resume Builder left pane.
 */
export const SectionContainer = ({
  id,
  title,
  subtitle,
  isVisible = true,
  defaultOpen = true,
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
        'transition-opacity',
        !isVisible && 'opacity-60'
      )}
    >
      {/* Flat Section Header */}
      <div className="pb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              {title}
            </h2>
            {!isVisible && (
              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 font-semibold rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <EyeOff className="w-3 h-3" />
                <span>Hidden</span>
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-[13px] mt-1 text-[#64748B] dark:text-[#A8B5CA]">
              {subtitle}
            </p>
          )}
        </div>

        {/* Right Action Controls: Reorder + Visibility + Delete */}
        <div
          className="flex items-center gap-1 shrink-0 pt-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          {(onMoveUp || onMoveDown) && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onMoveUp) onMoveUp();
                }}
                disabled={!onMoveUp}
                aria-label="Move section up"
                title="Move section up"
                className="w-7 h-7 rounded-md text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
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
                title="Move section down"
                className="w-7 h-7 rounded-md text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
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
              className="w-7 h-7 rounded-md text-[#64748B] dark:text-[#A8B5CA] hover:text-[#5064F5] hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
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
              className="w-7 h-7 rounded-md text-[#64748B] hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Flat Body Content */}
      {isOpen && (
        <div id={`section-body-${id}`} className="animate-in fade-in duration-150">
          {children}
        </div>
      )}
    </section>
  );
};
