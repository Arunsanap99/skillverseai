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
  const sectionOrder = useResumeStore((state) => state.resume?.sectionOrder || []);
  const orderIdx = sectionOrder.indexOf(id);
  const numberLabel = orderIdx >= 0 ? String(orderIdx + 1).padStart(2, '0') : null;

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
        'rounded-[14px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] hover:border-[#5064F5]/45 transition-all overflow-hidden group',
        !isVisible && 'opacity-60',
        isOpen && 'border-[#5064F5]/40 dark:border-[#3B4B6B] shadow-sm'
      )}
    >
      {/* Card Header */}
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
        className="px-3.5 sm:px-4 py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 cursor-pointer select-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]/30"
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {numberLabel ? (
            <div
              className={cn(
                'w-8 h-7 rounded-[8px] flex items-center justify-center shrink-0 transition-colors border font-mono text-xs font-bold',
                isOpen
                  ? 'bg-[#5064F5] text-white border-[#5064F5]'
                  : 'bg-[#5064F5]/12 text-[#5064F5] dark:text-[#7B8CFF] border-[#5064F5]/25'
              )}
            >
              {numberLabel}
            </div>
          ) : (
            Icon && (
              <div
                className={cn(
                  'w-8 h-7 rounded-[8px] flex items-center justify-center shrink-0 transition-colors border',
                  isOpen
                    ? 'bg-[#5064F5]/12 text-[#5064F5] dark:text-[#7B8CFF] border-[#5064F5]/30'
                    : 'bg-white dark:bg-[#111A29] text-[#5064F5] dark:text-[#7B8CFF] border-[#DCE3EE] dark:border-[#303C50]'
                )}
              >
                <Icon className="w-4 h-4" />
              </div>
            )
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#5064F5] transition-colors">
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
              <p className="text-xs mt-0.5 truncate max-w-full sm:max-w-[270px] text-[#64748B] dark:text-[#A8B5CA]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right Action Controls: Count Pill + Reorder + Visibility + Collapse */}
        <div
          className="flex items-center justify-end sm:justify-start gap-1.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {count !== undefined && count > 0 && (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white dark:bg-[#111A29] text-[#64748B] dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50]">
              {count} {count === 1 ? 'item' : 'items'}
            </span>
          )}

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
                className="w-7 h-7 rounded-[8px] border border-transparent hover:border-[#DCE3EE] dark:hover:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white hover:bg-white dark:hover:bg-[#111A29] disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-all cursor-pointer"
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
                className="w-7 h-7 rounded-[8px] border border-transparent hover:border-[#DCE3EE] dark:hover:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white hover:bg-white dark:hover:bg-[#111A29] disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-all cursor-pointer"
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
              className="w-7 h-7 rounded-[8px] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#5064F5] hover:bg-white dark:hover:bg-[#111A29] flex items-center justify-center transition-colors cursor-pointer"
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
              className="w-7 h-7 rounded-[8px] text-[#64748B] hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleCardClick}
            aria-label={isOpen ? 'Collapse section' : 'Expand section'}
            title={isOpen ? 'Collapse section' : 'Expand section'}
            className="w-7 h-7 rounded-[8px] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#5064F5] hover:bg-white dark:hover:bg-[#111A29] flex items-center justify-center transition-all cursor-pointer"
          >
            <ChevronDown
              className={cn(
                'w-4 h-4 transition-transform duration-200',
                isOpen && 'rotate-180 text-[#5064F5]'
              )}
            />
          </button>
        </div>
      </div>

      {/* Card Body Content */}
      {isOpen && (
        <div
          id={`section-body-${id}`}
          className="px-4 py-4 border-t border-[#DCE3EE] dark:border-[#303C50] bg-white/80 dark:bg-[#161D2E] animate-in fade-in duration-150"
        >
          {children}
        </div>
      )}
    </section>
  );
};
