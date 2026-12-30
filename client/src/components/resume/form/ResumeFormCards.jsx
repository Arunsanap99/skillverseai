import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { getEditorInputClasses, getEditorLabelClasses, getEditorTextareaClasses } from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';


const buttonBase = 'inline-flex items-center justify-center rounded-lg font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-40 disabled:pointer-events-none shrink-0 [&>svg]:size-4';
const primary = 'border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 hover:border-indigo-300 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25';
const secondary = 'border border-app-border bg-app-card text-app-text hover:bg-app-hover';

export const BTN_PRIMARY_CLASS = cn(buttonBase, primary, 'min-h-10 gap-2 px-4 text-sm');
export const BTN_SECONDARY_CLASS = cn(buttonBase, secondary, 'min-h-10 gap-2 px-4 text-sm');
export const BTN_COMPACT_PRIMARY_CLASS = BTN_PRIMARY_CLASS;
export const BTN_COMPACT_SECONDARY_CLASS = BTN_SECONDARY_CLASS;
export const BTN_ICON_ACTION_CLASS = cn(buttonBase, secondary, 'size-10 text-app-muted hover:text-app-text');
export const BTN_ICON_DANGER_CLASS = cn(BTN_ICON_ACTION_CLASS, 'hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400');

export const FORM_LABEL_CLASS = getEditorLabelClasses();
export const FORM_INPUT_CLASS = getEditorInputClasses();
export const FORM_SELECT_CLASS = getEditorInputClasses(false, 'cursor-pointer');
export const FORM_TEXTAREA_CLASS = getEditorTextareaClasses();

export const FormField = ({
  label,
  required = false,
  icon: Icon = null,
  className = '',
  children,
}) => (
  <div className={cn('space-y-1', className)}>
    {label && (
      <label className={FORM_LABEL_CLASS}>
        <span>{label}</span>
        {required && <span className="text-indigo-500 dark:text-[#748BFF] ml-0.5">*</span>}
      </label>
    )}
    {Icon ? (
      <div className="relative flex items-center">
        <Icon className="w-4 h-4 text-slate-400 dark:text-[#64748B] absolute left-3 pointer-events-none" />
        <div className="w-full [&>input]:pl-9 [&>select]:pl-9">{children}</div>
      </div>
    ) : (
      children
    )}
  </div>
);

export const FormSectionToolbar = ({
  count = null,
  countLabel = 'items',
  statusText = null,
  statusTone = 'neutral', // 'neutral' | 'success' | 'primary'
  actionLabel = null,
  onAction = null,
  actionIcon: ActionIcon = Plus,
  leftSlot = null,
}) => {
  const badgeStyle =
    statusTone === 'success'
      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
      : statusTone === 'primary'
        ? 'bg-indigo-500/10 text-indigo-600 dark:text-[#96A8FF] border-indigo-500/25'
        : 'bg-slate-50 dark:bg-[#151E35] text-slate-500 dark:text-[#94A3B8] border-slate-200 dark:border-[#26334A]';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        {count !== null && (
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#151E35] border border-slate-200 dark:border-[#26334A] text-xs font-semibold text-slate-900 dark:text-[#F4F6FC]">
            {count} {countLabel}
          </span>
        )}
        {statusText && (
          <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold', badgeStyle)}>
            {statusTone === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
            <span>{statusText}</span>
          </span>
        )}
        {leftSlot}
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={BTN_PRIMARY_CLASS}
        >
          <ActionIcon className="w-4 h-4 shrink-0" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};

export const ResumeEntryCard = ({
  icon: Icon,
  badgeLabel,
  title,
  onTitleChange = null,
  titlePlaceholder = 'Untitled',
  subtitle = null,
  statusLabel = null,
  statusComplete = false,
  itemCountLabel = null,
  defaultExpanded = true,
  expanded: controlledExpanded = undefined,
  onToggleExpand = null,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp = null,
  onMoveDown = null,
  onDelete = null,
  deleteTitle = 'Delete item',
  headerExtra = null,
  children,
}) => {
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const expanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;
  const toggleExpand = () => {
    if (onToggleExpand) {
      onToggleExpand(!expanded);
    } else {
      setInternalExpanded((prev) => !prev);
    }
  };
  const [editingTitle, setEditingTitle] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, scale: 0.985 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={cn(
        'rounded-xl border p-4 sm:p-5 bg-app-card shadow-sm transition-colors space-y-4 focus-within:border-indigo-400',
        expanded ? 'border-app-border' : 'border-app-border hover:border-indigo-400/60'
      )}
    >
      {/* Shared Card Header (Skills & Tech Stack Standard) */}
      <div
        onClick={(e) => {
          if (e.target.closest('button, input, a, label')) return;
          toggleExpand();
        }}
        className={cn(
          'flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 cursor-pointer select-none',
          expanded && 'pb-4 border-b border-app-border'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-60">
          {Icon && (
            <span className="size-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </span>
          )}

          {badgeLabel && (
            <span className="hidden sm:inline px-2 py-0.5 rounded-md bg-indigo-500/12 border border-indigo-400/20 text-indigo-600 dark:text-indigo-300 font-mono text-[11px] font-bold shrink-0">
              {badgeLabel}
            </span>
          )}

          <div className="min-w-0 flex-1">
            {onTitleChange && editingTitle ? (
              <input
                type="text"
                data-compact="true"
                autoFocus
                value={title || ''}
                onChange={(e) => onTitleChange(e.target.value)}
                onBlur={() => setEditingTitle(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setEditingTitle(false);
                }}
                placeholder={titlePlaceholder}
                className="w-full max-w-xs h-8 px-2.5 rounded-lg border border-indigo-500 bg-white dark:bg-[#0B1222] text-xs font-bold text-slate-900 dark:text-[#F4F6FC] focus:outline-none"
              />
            ) : (
              <div className="flex items-center gap-1.5 min-w-0">
                <h3
                  onClick={onTitleChange ? () => setEditingTitle(true) : undefined}
                  title={onTitleChange ? 'Click to rename' : title}
                  className={cn(
                    'text-sm font-semibold text-app-text break-words',
                    onTitleChange && 'cursor-pointer hover:text-indigo-500 dark:hover:text-[#96A8FF]'
                  )}
                >
                  {title || titlePlaceholder}
                </h3>
                {onTitleChange && (
                  <button
                    type="button"
                    onClick={() => setEditingTitle(true)}
                    title="Rename"
                    aria-label="Rename category"
                    className="w-6 h-6 rounded-md text-slate-400 dark:text-[#94A3B8] hover:text-indigo-500 hover:bg-indigo-500/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                )}
                {subtitle && (
                  <span className="text-xs text-slate-500 dark:text-[#94A3B8] truncate hidden xl:inline">
                    • {subtitle}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Controls: Count, Status, Reorder, Expand/Collapse, Delete */}
        <div className="flex max-w-full items-center gap-2 flex-wrap">
          {itemCountLabel && (
            <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0A101E]/80 border border-slate-200 dark:border-white/[0.08] text-xs font-medium tabular-nums text-slate-500 dark:text-slate-300">
              {itemCountLabel}
            </span>
          )}

          {statusLabel && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border',
                statusComplete
                  ? 'bg-emerald-500/12 border-emerald-400/25 text-emerald-600 dark:text-emerald-300'
                  : statusLabel.toLowerCase() === 'optional'
                    ? 'bg-slate-500/10 border-slate-400/20 text-slate-500 dark:text-slate-400'
                    : 'bg-amber-500/12 border-amber-400/25 text-amber-600 dark:text-amber-300'
              )}
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  statusComplete
                    ? 'bg-emerald-400'
                    : statusLabel.toLowerCase() === 'optional'
                      ? 'bg-slate-400'
                      : 'bg-amber-400'
                )}
              />
              {statusLabel}
            </span>
          )}

          {headerExtra}

          {onMoveUp && (
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              title="Move up"
              aria-label="Move item up"
              className={BTN_ICON_ACTION_CLASS}
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}

          {onMoveDown && (
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              title="Move down"
              aria-label="Move item down"
              className={BTN_ICON_ACTION_CLASS}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleExpand}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse section card' : 'Expand section card'}
            title={expanded ? 'Collapse' : 'Expand'}
            className={BTN_ICON_ACTION_CLASS}
          >
            <ChevronDown
              className={cn('w-4 h-4 transition-transform duration-200', expanded && 'rotate-180')}
            />
          </button>

          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              title={deleteTitle}
              aria-label={deleteTitle}
              className={BTN_ICON_DANGER_CLASS}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Card Body (200ms Smooth Transition) */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="space-y-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export const SkillChipEditor = ({
  chips = [],
  onAddChip,
  onRemoveChip,
  placeholder = 'Type an item and press Enter...',
  addLabel = 'Add',
  chipEmptyText = 'No items added yet.',
}) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddChip?.(trimmed);
    setDraft('');
  };

  return (
    <div className="space-y-3">
      {chips.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <AnimatePresence>
            {chips.map((item, idx) => (
              <motion.span
                key={`${item}-${idx}`}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.16 }}
                className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-[9px] text-xs font-semibold bg-white dark:bg-[#0B1222] text-slate-900 dark:text-[#F4F6FC] border border-slate-200 dark:border-[#26334A] hover:border-indigo-500/45 transition-colors shadow-2xs dark:shadow-none"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => onRemoveChip?.(idx)}
                  aria-label={`Remove ${item}`}
                  className="w-5 h-5 rounded-full text-slate-400 dark:text-[#94A3B8] hover:text-rose-500 hover:bg-rose-500/15 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{chipEmptyText}</p>
      )}

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={placeholder}
          className={cn(FORM_INPUT_CLASS, 'flex-1 min-w-0')}
        />
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!draft.trim()}
          className={cn(BTN_PRIMARY_CLASS, 'h-10 px-3 sm:px-4 shrink-0')}
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>{addLabel}</span>
        </button>
      </div>
    </div>
  );
};

export const ResumeAddMoreButton = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group w-full min-h-10 px-4 rounded-lg border border-dashed border-app-border hover:border-indigo-500/60 bg-slate-50/70 dark:bg-[#151E35]/35 hover:bg-indigo-500/[0.06] text-[13px] font-semibold text-slate-900 dark:text-[#F4F6FC] hover:text-indigo-600 dark:hover:text-[#96A8FF] flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer active:scale-[0.99]"
  >
    <span className="w-6 h-6 rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-[#96A8FF] group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
      <Plus className="w-3.5 h-3.5" />
    </span>
    <span>{label}</span>
  </button>
);

export const ResumeEmptyStateCard = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondarySlot = null,
}) => (
  <div className="rounded-xl p-5 sm:p-8 border border-dashed border-slate-300 dark:border-app-border bg-slate-50/70 dark:bg-app-card space-y-4">
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="flex flex-col items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-[#96A8FF] flex items-center justify-center shrink-0">
          {Icon && <Icon className="w-5 h-5" />}
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-app-text">{title}</h3>
          <p className="text-sm text-app-muted max-w-md leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={BTN_PRIMARY_CLASS}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>

    {secondarySlot && (
      <div className="pt-3.5 border-t border-slate-200/80 dark:border-[#24324E]/70">{secondarySlot}</div>
    )}
  </div>
);
