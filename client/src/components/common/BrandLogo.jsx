import React, { useId } from 'react';

export const BrandLogo = ({ size = 'md', showText = true, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `sv-brand-${uid}`;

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
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${current.icon} shrink-0 drop-shadow-sm`}
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="60" x2="60" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="55%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={`url(#${gradId})`}
        />
        <path
          d="M31 15C32.7 25.2 38.8 31.3 49 33C38.8 34.7 32.7 40.8 31 51C29.3 40.8 23.2 34.7 13 33C23.2 31.3 29.3 25.2 31 15Z"
          fill="#FFFFFF"
        />
        <path
          d="M46 13.5C46.5 16.5 48 18 51 18.5C48 19 46.5 20.5 46 23.5C45.5 20.5 44 19 41 18.5C44 18 45.5 16.5 46 13.5Z"
          fill="#E0E7FF"
        />
      </svg>

      {showText && (
        <span className={`leading-none tracking-[-0.03em] text-slate-900 dark:text-white font-bold whitespace-nowrap ${current.text}`}>
          SkillVerse<span className={`text-indigo-600 dark:text-indigo-400 font-semibold ${size === 'nav' ? 'hidden sm:inline' : ''}`}> AI</span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
