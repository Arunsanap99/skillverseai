import React from 'react';

export const BrandLogo = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    xs: { icon: 'w-6 h-6', svg: 24, text: 'text-[11px]', sub: 'text-[8px]' },
    sm: { icon: 'w-7 h-7', svg: 28, text: 'text-xs', sub: 'text-[9px]' },
    md: { icon: 'w-8 h-8', svg: 32, text: 'text-sm', sub: 'text-[10px]' },
    lg: { icon: 'w-10 h-10', svg: 40, text: 'text-base', sub: 'text-[11px]' },
  };

  const current = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* High-Tech Vector Logo Icon */}
      <div className={`relative ${current.icon} flex-shrink-0 flex items-center justify-center rounded-xl bg-gradient-to-tr from-[#059669] via-[#10B981] to-[#34D399] shadow-md shadow-emerald-500/20`}>
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5 text-white"
        >
          {/* Mortarboard Graduation Cap Geometric Crest */}
          <path
            d="M16 5L3 11.5L16 18L29 11.5L16 5Z"
            fill="currentColor"
            fillOpacity="0.95"
          />
          {/* Cap Lower Base / Horizon */}
          <path
            d="M8 14.5V20.5C8 23.5 11.5 26.5 16 26.5C20.5 26.5 24 23.5 24 20.5V14.5L16 18.5L8 14.5Z"
            fill="currentColor"
            fillOpacity="0.75"
          />
          {/* Neural AI Spark Diamond at the Center */}
          <path
            d="M16 11L17.5 13.5L20 15L17.5 16.5L16 19L14.5 16.5L12 15L14.5 13.5L16 11Z"
            fill="#FDE047"
          />
          {/* Tassel Node */}
          <path
            d="M27 12.5V18.5C27 19.3 26.3 20 25.5 20C24.7 20 24 19.3 24 18.5V13"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex flex-col min-w-0 leading-none">
          <div className="flex items-center gap-1">
            <span className={`font-extrabold tracking-tight text-app-text ${current.text}`}>
              SkillVerse
            </span>
            <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-300 text-xs">
              AI
            </span>
          </div>
          <span className={`text-emerald-400/80 font-medium tracking-tight mt-1 truncate ${current.sub}`}>
            Career & Placement
          </span>
        </div>
      )}
    </div>
  );
};

