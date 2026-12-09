import React from 'react';

export const ResumeMatchIllustration = () => (
  <svg viewBox="0 0 170 132" className="w-28 h-24 sm:w-36 sm:h-28 shrink-0 drop-shadow-[0_12px_28px_rgba(79,70,229,0.55)]" aria-hidden="true">
    <defs>
      <radialGradient id="resumeSoftGlow" cx="50%" cy="55%" r="50%">
        <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="docBack3d" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#818CF8" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#312E81" stopOpacity="0.7" />
      </linearGradient>
      <linearGradient id="docFront3d" x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="55%" stopColor="#E0E7FF" />
        <stop offset="100%" stopColor="#A5B4FC" />
      </linearGradient>
      <linearGradient id="checkGrad3d" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6EE7B7" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>
    <ellipse cx="85" cy="70" rx="70" ry="48" fill="url(#resumeSoftGlow)" />
    <g transform="rotate(-14 62 66)">
      <rect x="20" y="18" width="68" height="88" rx="11" fill="url(#docBack3d)" stroke="#A5B4FC" strokeOpacity="0.5" strokeWidth="1.2" />
    </g>
    <g transform="rotate(-3 84 62)">
      <rect x="46" y="14" width="74" height="92" rx="12" fill="url(#docFront3d)" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1" />
      <circle cx="83" cy="36" r="10.5" fill="#4F46E5" />
      <circle cx="80" cy="33" r="3" fill="#93C5FD" fillOpacity="0.6" />
      <rect x="61" y="54" width="44" height="5.5" rx="2.75" fill="#4338CA" fillOpacity="0.72" />
      <rect x="57" y="65" width="52" height="4" rx="2" fill="#4338CA" fillOpacity="0.4" />
      <rect x="57" y="74" width="48" height="4" rx="2" fill="#4338CA" fillOpacity="0.4" />
      <rect x="57" y="83" width="34" height="4" rx="2" fill="#4338CA" fillOpacity="0.4" />
    </g>
    <circle cx="118" cy="88" r="16.5" fill="url(#checkGrad3d)" stroke="#11182B" strokeWidth="3" />
    <path d="M111 88.5l4.5 4.5 9.5-9.5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const AiChipIllustration = () => (
  <svg viewBox="0 0 180 126" className="w-36 h-24 sm:w-44 sm:h-28 shrink-0 drop-shadow-[0_10px_26px_rgba(59,130,246,0.45)]" aria-hidden="true">
    <defs>
      <radialGradient id="chipFloor" cx="50%" cy="55%" r="50%">
        <stop offset="0%" stopColor="#818CF8" stopOpacity="0.75" />
        <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="chipCore3d" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6366F1" />
        <stop offset="50%" stopColor="#4338CA" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="chipRim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#BFDBFE" />
        <stop offset="100%" stopColor="#60A5FA" />
      </linearGradient>
    </defs>
    <ellipse cx="90" cy="88" rx="78" ry="24" fill="url(#chipFloor)" />
    <ellipse cx="90" cy="88" rx="64" ry="18" fill="none" stroke="#60A5FA" strokeOpacity="0.45" strokeWidth="1.2" />
    <ellipse cx="90" cy="88" rx="48" ry="12" fill="none" stroke="#A5B4FC" strokeOpacity="0.7" strokeWidth="1.5" />
    {[68, 79, 90, 101, 112].map((x) => (
      <line key={`t-${x}`} x1={x} y1="18" x2={x} y2="33" stroke="#93C5FD" strokeWidth="2.2" strokeLinecap="round" />
    ))}
    {[45, 57, 69].map((y) => (
      <g key={`s-${y}`}>
        <line x1="44" y1={y} x2="57" y2={y} stroke="#93C5FD" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="123" y1={y} x2="136" y2={y} stroke="#93C5FD" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    ))}
    <rect x="57" y="31" width="66" height="54" rx="13" fill="url(#chipCore3d)" stroke="url(#chipRim)" strokeWidth="1.8" />
    <rect x="61" y="34" width="58" height="20" rx="9" fill="#FFFFFF" fillOpacity="0.1" />
    <text x="90" y="56" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800" fontFamily="sans-serif">
      AI
    </text>
    <text x="90" y="72" textAnchor="middle" fill="#DBEAFE" fontSize="10" fontWeight="700" fontFamily="sans-serif">
      Match
    </text>
  </svg>
);

export const LaptopSearchIllustration = () => (
  <svg viewBox="0 0 210 150" className="w-44 h-32 sm:w-52 sm:h-36 shrink-0 drop-shadow-[0_14px_28px_rgba(37,99,235,0.4)]" aria-hidden="true">
    <defs>
      <linearGradient id="screenBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1E296B" />
        <stop offset="100%" stopColor="#312E81" />
      </linearGradient>
      <linearGradient id="laptopFrame" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#818CF8" />
        <stop offset="100%" stopColor="#4F46E5" />
      </linearGradient>
    </defs>
    {/* Laptop Screen */}
    <g transform="skewY(-5)">
      <rect x="34" y="20" width="128" height="82" rx="9" fill="url(#screenBg)" stroke="url(#laptopFrame)" strokeWidth="3" />
      {/* Mini UI bars inside screen */}
      <rect x="44" y="30" width="52" height="6" rx="3" fill="#60A5FA" fillOpacity="0.8" />
      <rect x="44" y="44" width="106" height="12" rx="4" fill="#4F46E5" fillOpacity="0.45" stroke="#818CF8" strokeOpacity="0.4" />
      <rect x="44" y="61" width="106" height="12" rx="4" fill="#4F46E5" fillOpacity="0.45" stroke="#818CF8" strokeOpacity="0.4" />
      <rect x="44" y="78" width="76" height="12" rx="4" fill="#4F46E5" fillOpacity="0.35" />
    </g>
    {/* Laptop Base */}
    <path d="M22 104 L156 92 L176 116 L40 128 Z" fill="#312E81" stroke="#818CF8" strokeWidth="1.8" />
    {/* Magnifying Glass */}
    <circle cx="152" cy="84" r="24" fill="#60A5FA" fillOpacity="0.18" stroke="#E0E7FF" strokeWidth="4" />
    <circle cx="145" cy="77" r="6" fill="#FFFFFF" fillOpacity="0.35" />
    <line x1="168" y1="102" x2="188" y2="124" stroke="#C7D2FE" strokeWidth="6" strokeLinecap="round" />
  </svg>
);
