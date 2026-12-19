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
          <linearGradient id={gradId} x1="6" y1="58" x2="58" y2="6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6D28D9" />
            <stop offset="52%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#14F1D9" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="15"
          fill={`url(#${gradId})`}
        />
        <path
          d="M32 16.5C33.4 25.5 38.5 30.6 47.5 32C38.5 33.4 33.4 38.5 32 47.5C30.6 38.5 25.5 33.4 16.5 32C25.5 30.6 30.6 25.5 32 16.5Z"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M44 16.5V23.5M40.5 20H47.5" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="19" cy="45.5" r="2.6" fill="#FFFFFF" />
      </svg>

      {showText && (
        <span className={`leading-none tracking-[-0.035em] text-app-text font-bold whitespace-nowrap ${current.text}`}>
          SkillVerse<span className={`text-purple-primary font-semibold ${size === 'nav' ? 'hidden sm:inline' : ''}`}> AI</span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
