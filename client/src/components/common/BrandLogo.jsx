import React, { useId } from 'react';

export const BrandLogo = ({ size = 'md', showText = true, className = '' }) => {
  const id = useId().replace(/:/g, '');
  const sizes = {
    xs: { icon: 'w-6 h-6', text: 'text-sm', badge: 'text-[9px] px-1 py-0.5' },
    sm: { icon: 'w-7 h-7', text: 'text-base', badge: 'text-[9.5px] px-1.5 py-0.5' },
    nav: { icon: 'w-8 h-8', text: 'text-[17px] max-[339px]:text-sm', badge: 'text-[10px] px-1.5 py-[1px]' },
    md: { icon: 'w-9 h-9', text: 'text-lg', badge: 'text-[10px] px-1.5 py-0.5' },
    lg: { icon: 'w-11 h-11', text: 'text-xl', badge: 'text-[11px] px-2 py-0.5' },
  };
  const current = sizes[size] || sizes.md;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none group ${className}`}>
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${current.icon} shrink-0 drop-shadow-[0_2px_10px_rgba(76,78,204,0.3)] transition-transform duration-200 group-hover:scale-[1.04]`}
      >
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#151E38" />
            <stop offset="52%" stopColor="#0B1222" />
            <stop offset="100%" stopColor="#060A14" />
          </linearGradient>
          <linearGradient id={`${id}-top`} x1="20" y1="74" x2="72" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E2EAFF" />
            <stop offset="55%" stopColor="#F7F9FF" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient id={`${id}-bot`} x1="28" y1="80" x2="80" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4C4ECC" />
            <stop offset="48%" stopColor="#6B7BFF" />
            <stop offset="100%" stopColor="#A8B8FF" />
          </linearGradient>
          <linearGradient id={`${id}-border`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#96A8FF" stopOpacity="0.38" />
            <stop offset="50%" stopColor="#4C4ECC" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        <rect width="100" height="100" rx="22" fill={`url(#${id}-bg)`} />
        <rect x="0.75" y="0.75" width="98.5" height="98.5" rx="21.25" stroke={`url(#${id}-border)`} strokeWidth="1.5" />

        {/* Upper-left blade: smooth alabaster-to-white */}
        <path
          d="M72.8 18.2 L66.8 29.0 L48.6 37.3 C42.2 40.2 40.2 45.4 43.4 51.0 L48.4 59.6 L24.4 70.6 L17.4 70.6 L23.4 59.8 L36.8 53.7 L34.3 49.4 C28.8 39.8 32.6 29.6 44.2 24.3 C51.6 20.9 62.6 18.2 72.8 18.2 Z"
          fill={`url(#${id}-top)`}
        />

        {/* Lower-right blade: exact 180° rotational symmetry */}
        <g transform="rotate(180 50 50)">
          <path
            d="M72.8 18.2 L66.8 29.0 L48.6 37.3 C42.2 40.2 40.2 45.4 43.4 51.0 L48.4 59.6 L24.4 70.6 L17.4 70.6 L23.4 59.8 L36.8 53.7 L34.3 49.4 C28.8 39.8 32.6 29.6 44.2 24.3 C51.6 20.9 62.6 18.2 72.8 18.2 Z"
            fill={`url(#${id}-bot)`}
          />
        </g>
      </svg>

      {showText && (
        <span className={`inline-flex items-center gap-1.5 leading-none tracking-[-0.03em] text-app-text font-bold whitespace-nowrap ${current.text}`}>
          <span>SkillVerse</span>
          <span
            className={`rounded-md bg-primary/15 text-purple-primary border border-purple-secondary/30 font-semibold tracking-wide leading-none ${current.badge} ${
              size === 'nav' ? 'hidden sm:inline-flex items-center' : 'inline-flex items-center'
            }`}
          >
            AI
          </span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
