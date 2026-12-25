import { cn } from './cn';

/**
 * Shared styling helpers for Resume Section Editor components.
 * Aligned with SkillVerse AI Midnight Navy dark theme tokens.
 */
export const getEditorInputClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-white dark:bg-[#0B1222] border border-slate-200 dark:border-[#26334A] hover:border-slate-300 dark:hover:border-[#34435E] focus:border-indigo-500 dark:focus:border-[#748BFF] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-[10px] h-[42px] px-3.5 text-[13.5px] text-slate-900 dark:text-[#F4F6FC] placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors font-medium',
    extra
  );
};

export const getEditorTextareaClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-white dark:bg-[#0B1222] border border-slate-200 dark:border-[#26334A] hover:border-slate-300 dark:hover:border-[#34435E] focus:border-indigo-500 dark:focus:border-[#748BFF] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-[10px] p-3.5 text-[13.5px] text-slate-900 dark:text-[#F4F6FC] placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-y transition-colors font-medium custom-scrollbar leading-relaxed',
    extra
  );
};

export const getEditorItemCardClasses = (_isRetro, extra = '') => {
  return cn(
    'border-b border-slate-200/90 dark:border-[#26334A] last:border-b-0 pb-5 pt-2 bg-transparent transition-colors group/item',
    extra
  );
};

export const getEditorLabelClasses = (_isRetro, extra = '') => {
  return cn('text-[13px] font-semibold text-slate-900 dark:text-[#F4F6FC] block mb-1.5', extra);
};
