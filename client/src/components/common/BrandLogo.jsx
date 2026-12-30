import React from 'react';

export const BrandLogo = ({ size = 'md', showText = true, className = '' }) => {
  const sizes = {
    xs: { icon: 'w-6 h-6', text: 'text-sm' },
    sm: { icon: 'w-7 h-7', text: 'text-base' },
    nav: { icon: 'w-7 h-7 sm:w-8 sm:h-8', text: 'text-[17px] max-[339px]:text-sm' },
    md: { icon: 'w-8 h-8 sm:w-9 sm:h-9', text: 'text-lg' },
    lg: { icon: 'w-10 h-10', text: 'text-xl' },
  };
  const current = sizes[size] || sizes.md;

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <img
        src="/logo.png"
        alt=""
        aria-hidden="true"
        className={`${current.icon} rounded-full shrink-0 object-contain bg-white shadow-sm ring-1 ring-slate-200/80 dark:ring-white/15`}
      />

      {showText && (
        <span className={`leading-none tracking-[-0.03em] text-slate-900 dark:text-white font-bold whitespace-nowrap ${current.text}`}>
          SkillVerse<span className={`text-indigo-600 dark:text-indigo-400 font-semibold ${size === 'nav' ? 'hidden sm:inline' : ''}`}> AI</span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
