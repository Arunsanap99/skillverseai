import { cn } from './cn';

/**
 * Shared styling helpers for Resume Section Editor components.
 * Aligned with SkillVerse AI Midnight Navy dark theme tokens.
 */
export const getEditorInputClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-app-input focus:bg-app-card border border-app-border hover:border-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg h-12 px-3.5 text-sm text-app-text placeholder:text-slate-500 dark:placeholder:text-slate-400 transition-colors font-medium',
    extra
  );
};

export const getEditorTextareaClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-app-input focus:bg-app-card border border-app-border hover:border-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg p-3.5 text-sm text-app-text placeholder:text-slate-500 dark:placeholder:text-slate-400 resize-y transition-colors font-medium custom-scrollbar leading-relaxed',
    extra
  );
};

export const getEditorItemCardClasses = (_isRetro, extra = '') => {
  return cn(
    'rounded-[14px] bg-slate-50/80 dark:bg-app-input border border-app-border hover:border-indigo-500/40 shadow-2xs dark:shadow-none overflow-hidden transition-colors group/item',
    extra
  );
};

export const getEditorLabelClasses = (_isRetro, extra = '') => {
  return cn('text-[13px] font-semibold text-app-muted block mb-1.5', extra);
};
