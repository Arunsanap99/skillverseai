import { cn } from './cn';

/**
 * Shared styling helpers for Resume Section Editor components.
 * Provides clean, modern SaaS UI styles with crisp, structured borders.
 */
export const getEditorInputClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-white dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] hover:border-slate-300 dark:hover:border-[#475569] focus:border-[#5064F5] dark:focus:border-[#5064F5] focus:outline-none focus:ring-2 focus:ring-[#5064F5]/20 rounded-[10px] h-[42px] px-3.5 text-[13.5px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]/80 dark:placeholder:text-[#A8B5CA]/65 transition-colors font-medium',
    extra
  );
};

export const getEditorTextareaClasses = (_isRetro, extra = '') => {
  return cn(
    'w-full bg-white dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] hover:border-slate-300 dark:hover:border-[#475569] focus:border-[#5064F5] dark:focus:border-[#5064F5] focus:outline-none focus:ring-2 focus:ring-[#5064F5]/20 rounded-[10px] p-3.5 text-[13.5px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B]/80 dark:placeholder:text-[#A8B5CA]/65 resize-y transition-colors font-medium custom-scrollbar leading-relaxed',
    extra
  );
};

export const getEditorItemCardClasses = (_isRetro, extra = '') => {
  return cn(
    'rounded-[14px] bg-[#F8FAFC] dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/45 shadow-2xs overflow-hidden transition-colors group/item',
    extra
  );
};

export const getEditorLabelClasses = (_isRetro, extra = '') => {
  return cn('text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] block mb-1.5', extra);
};
