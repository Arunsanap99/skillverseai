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
import { cn } from '../../../utils/cn';

export const BTN_PRIMARY_CLASS =
  'inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[10px] bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs sm:text-[13px] font-semibold shadow-[0_4px_14px_rgba(80,100,245,0.26)] hover:shadow-[0_6px_18px_rgba(80,100,245,0.34)] transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none shrink-0';

export const BTN_SECONDARY_CLASS =
  'inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] hover:bg-[#F8FAFC] dark:hover:bg-[#222E45] hover:border-[#5064F5]/55 text-[#0F172A] dark:text-[#F8FAFC] text-xs sm:text-[13px] font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none shrink-0';

export const BTN_COMPACT_PRIMARY_CLASS =
  'inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-[9px] bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold shadow-[0_2px_8px_rgba(80,100,245,0.24)] transition-all duration-150 cursor-pointer active:scale-[0.98] shrink-0';

export const BTN_COMPACT_SECONDARY_CLASS =
  'inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-[9px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] hover:border-[#5064F5]/55 hover:text-[#5064F5] hover:bg-[#5064F5]/[0.05] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98] shrink-0';

export const BTN_ICON_ACTION_CLASS =
  'w-8 h-8 rounded-[9px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] text-[#64748B] dark:text-[#A8B5CA] hover:border-[#5064F5]/55 hover:text-[#5064F5] hover:bg-[#5064F5]/[0.06] flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 disabled:opacity-30 disabled:pointer-events-none shrink-0';

export const BTN_ICON_DANGER_CLASS =
  'w-8 h-8 rounded-[9px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] text-[#64748B] dark:text-[#A8B5CA] hover:border-rose-500/45 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 shrink-0';

export const FORM_LABEL_CLASS =
  'block text-[13.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5';

export const FORM_INPUT_CLASS =
  'w-full h-[42px] px-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] text-[13.5px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]/80 dark:placeholder:text-[#A8B5CA]/65 focus:outline-none focus:border-[#5064F5] focus:ring-2 focus:ring-[#5064F5]/20 transition-colors';

export const FORM_SELECT_CLASS =
  'w-full h-[42px] px-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] text-[13.5px] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#5064F5] focus:ring-2 focus:ring-[#5064F5]/20 transition-colors cursor-pointer';

export const FORM_TEXTAREA_CLASS =
  'w-full p-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] text-[13.5px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]/80 dark:placeholder:text-[#A8B5CA]/65 focus:outline-none focus:border-[#5064F5] focus:ring-2 focus:ring-[#5064F5]/20 transition-colors resize-none leading-relaxed';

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
        {required && <span className="text-[#5064F5] ml-0.5">*</span>}
      </label>
    )}
    {Icon ? (
      <div className="relative flex items-center">
        <Icon className="w-4 h-4 text-[#64748B] dark:text-[#A8B5CA] absolute left-3 pointer-events-none" />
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
        ? 'bg-[#5064F5]/10 text-[#5064F5] dark:text-[#7B8CFF] border-[#5064F5]/25'
        : 'bg-[#F8FAFC] dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] border-[#DCE3EE] dark:border-[#303C50]';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        {count !== null && (
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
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
      className="rounded-[14px] p-3.5 sm:p-[20px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] hover:border-[#5064F5]/45 transition-colors space-y-3.5 sm:space-y-4"
    >
      {/* Shared Card Header (Skills & Tech Stack Standard) */}
      <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3', expanded && 'pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]')}>
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {Icon && (
            <span className="w-8 h-8 rounded-[10px] bg-[#5064F5]/10 border border-[#5064F5]/20 text-[#5064F5] dark:text-[#7B8CFF] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </span>
          )}

          {badgeLabel && (
            <span className="px-2.5 py-1 rounded-lg bg-[#5064F5]/10 border border-[#5064F5]/20 text-[#5064F5] dark:text-[#7B8CFF] font-mono text-[11px] font-bold shrink-0">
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
                className="w-full max-w-xs h-8 px-2.5 rounded-lg border border-[#5064F5] bg-white dark:bg-[#111A29] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none"
              />
            ) : (
              <div className="flex items-center gap-1.5 min-w-0">
                <h3
                  onClick={onTitleChange ? () => setEditingTitle(true) : undefined}
                  title={onTitleChange ? 'Click to rename' : title}
                  className={cn(
                    'text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate',
                    onTitleChange && 'cursor-pointer hover:text-[#5064F5]'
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
                    className="w-6 h-6 rounded-md text-[#64748B] dark:text-[#A8B5CA] hover:text-[#5064F5] hover:bg-[#5064F5]/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                )}
                {subtitle && (
                  <span className="text-xs text-[#64748B] dark:text-[#A8B5CA] truncate hidden xl:inline">
                    • {subtitle}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Controls: Count, Status, Reorder, Expand/Collapse, Delete */}
        <div className="flex items-center justify-end sm:justify-start gap-1.5 flex-wrap shrink-0">
          {itemCountLabel && (
            <span className="px-2.5 py-1 rounded-[8px] bg-white dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] text-[11px] font-mono font-semibold text-[#64748B] dark:text-[#A8B5CA]">
              {itemCountLabel}
            </span>
          )}

          {statusLabel && (
            <span
              className={cn(
                'px-2.5 py-1 rounded-[8px] text-[11px] font-semibold border',
                statusComplete
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400'
              )}
            >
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
                className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-[9px] text-xs font-semibold bg-white dark:bg-[#111A29] text-[#0F172A] dark:text-[#F8FAFC] border border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/55 transition-colors shadow-2xs"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => onRemoveChip?.(idx)}
                  aria-label={`Remove ${item}`}
                  className="w-5 h-5 rounded-full text-[#64748B] dark:text-[#A8B5CA] hover:text-rose-500 hover:bg-rose-500/15 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <p className="text-xs text-[#64748B] dark:text-[#A8B5CA]">{chipEmptyText}</p>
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
          className={cn(BTN_PRIMARY_CLASS, 'h-[42px] px-3 sm:px-4 shrink-0')}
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
    className="group w-full h-11 px-4 rounded-[14px] border border-dashed border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5] bg-[#F8FAFC]/80 dark:bg-[#1B2436]/55 hover:bg-[#5064F5]/[0.06] text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#5064F5] flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer active:scale-[0.99]"
  >
    <span className="w-6 h-6 rounded-lg bg-[#5064F5]/12 text-[#5064F5] group-hover:bg-[#5064F5] group-hover:text-white flex items-center justify-center transition-colors">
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
  <div className="rounded-[14px] p-[20px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[#5064F5]/10 border border-[#5064F5]/20 text-[#5064F5] dark:text-[#7B8CFF] flex items-center justify-center shrink-0">
          {Icon && <Icon className="w-5 h-5" />}
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{title}</h3>
          <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] max-w-xl leading-relaxed">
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
      <div className="pt-3.5 border-t border-[#DCE3EE] dark:border-[#303C50]">{secondarySlot}</div>
    )}
  </div>
);
