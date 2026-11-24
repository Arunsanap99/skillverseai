import { cn } from './cn';

/**
 * Shared styling helpers for Resume Section Editor components.
 * Provides clean, modern SaaS UI styles with crisp, structured borders.
 */
export const getEditorInputClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-slate-50/70 dark:bg-white/[0.04] border border-slate-300 dark:border-white/[0.15] hover:border-slate-400 dark:hover:border-white/[0.25] focus:border-indigo-500 dark:focus:border-indigo-400 focus:bg-white dark:focus:bg-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg h-9 px-3 text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400/80 transition-colors font-medium',
    extra
  );
};

export const getEditorTextareaClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-slate-50/70 dark:bg-white/[0.04] border border-slate-300 dark:border-white/[0.15] hover:border-slate-400 dark:hover:border-white/[0.25] focus:border-indigo-500 dark:focus:border-indigo-400 focus:bg-white dark:focus:bg-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg p-3 text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400/80 resize-y transition-colors font-medium custom-scrollbar',
    extra
  );
};

export const getEditorItemCardClasses = (_isRetro, extra = '') => {
  return cn(
    'rounded-xl bg-slate-50/60 dark:bg-white/[0.03] border border-slate-300/80 dark:border-white/[0.12] hover:border-slate-400/90 dark:hover:border-white/[0.2] shadow-2xs overflow-hidden transition-all group/item',
    extra
  );
};

export const getEditorLabelClasses = (_isRetro, extra = '') => {
  return cn('text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5', extra);
};
