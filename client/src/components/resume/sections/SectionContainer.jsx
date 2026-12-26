import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Trash2,
  ChevronDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { cn } from '../../../utils/cn';

export const SectionRequest = React.createContext(null);

const iconButton = 'inline-flex h-9 w-9 items-center justify-center rounded-lg text-app-muted hover:bg-app-hover hover:text-app-text focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-30 disabled:pointer-events-none transition-colors';

/**
 * SectionContainer: Structured, clearly-bordered card container for Resume Builder sections.
 * Displays section icon, title, item count badge, subtitle, and action controls (Reorder, Visibility, Collapse).
 */
export const SectionContainer = ({
  id,
  title,
  icon: Icon,
  subtitle,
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

  const request = React.useContext(SectionRequest);
  const cardRef = React.useRef(null);
  React.useLayoutEffect(() => {
    if (request?.key !== id) return;
    setIsOpen(true);
    cardRef.current?.scrollIntoView({ block: "start" });
  }, [request, id]);

  const handleCardClick = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <section
      ref={cardRef}
      id={`section-${id}`}
      className={cn(
        'group scroll-mt-3 rounded-xl border bg-app-card shadow-sm transition-colors focus-within:border-indigo-400 dark:focus-within:border-indigo-400',
        isOpen ? 'border-indigo-200 dark:border-navy-border' : 'border-app-border hover:border-indigo-300 dark:hover:border-indigo-400/60',
        !isVisible && 'opacity-70'
      )}
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 sm:px-5 py-3.5">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={`section-body-${id}`}
          onClick={handleCardClick}
          className="flex flex-1 basis-52 items-center min-w-0 text-left rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {Icon && <Icon aria-hidden="true" className="size-8 rounded-lg bg-indigo-500/10 p-1.5 shrink-0 text-primary dark:text-indigo-300" />}
              <h2 className="text-base font-semibold tracking-tight text-app-text">
                {title}
              </h2>
              {!isVisible && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 font-semibold rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  <EyeOff className="w-3 h-3" />
                  <span>Hidden</span>
                </span>
              )}
            </div>
            {isOpen && subtitle && (
              <p className="text-[13px] mt-1.5 leading-5 text-app-muted">
                {subtitle}
              </p>
            )}
          </div>
        </button>

        {/* Right Action Controls: Count Pill + Reorder + Visibility + Collapse */}
        <div className="ml-auto flex items-center gap-1 shrink-0">
          {!isOpen && count !== undefined && count > 0 && (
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
                className={iconButton}
              >
                <ArrowUp className="w-4 h-4" />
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
                className={iconButton}
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          )}

          {onToggleVisibility && (
            <button
              type="button"
              onClick={onToggleVisibility}
              aria-label={isVisible ? 'Hide section from resume' : 'Show section on resume'}
              title={isVisible ? 'Hide section from resume' : 'Show section on resume'}
              className={iconButton}
            >
              {isVisible ? (
                <Eye className="w-4 h-4" />
              ) : (
                <EyeOff className="w-4 h-4 text-amber-500" />
              )}
            </button>
          )}

          {onDeleteCustom && (
            <button
              type="button"
              onClick={onDeleteCustom}
              aria-label="Delete section"
              title="Delete section"
              className={cn(iconButton, "hover:text-rose-500 hover:bg-rose-500/10")}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleCardClick}
            aria-label={isOpen ? 'Collapse section' : 'Expand section'}
            title={isOpen ? 'Collapse section' : 'Expand section'}
            className={iconButton}
          >
            <ChevronDown
              className={cn(
                'w-4 h-4 transition-transform duration-200',
                isOpen && 'rotate-180 text-primary dark:text-indigo-300'
              )}
            />
          </button>
        </div>
      </div>

      {/* Card Body Content */}
      {isOpen && (
        <div
          id={`section-body-${id}`}
          className="border-t border-app-border p-4 sm:p-5 animate-in fade-in duration-150"
        >
          {children}
        </div>
      )}
    </section>
  );
};
