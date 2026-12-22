import { IconBrandAirbnb, IconBrandDiscordFilled } from '@tabler/icons-react';
import React, { useState } from 'react';

const FALLBACK_PALETTE = [
  '#4F46E5',
  '#0369A1',
  '#047857',
  '#92400E',
  '#475569',
  '#6D28D9',
  '#0F766E',
  '#C2410C',
];

export const getDeterministicBrandColor = (name = '') => {
  const str = String(name || 'Company');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
};

export const CompanyAvatar = ({
  name = 'Company',
  logoUrl = '',
  primaryColor = '',
  size = 'md',
  className = '',
}) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const cleanName = String(name || 'C').trim();
  const initial = cleanName.charAt(0).toUpperCase() || 'C';
  const bg = primaryColor || getDeterministicBrandColor(cleanName);

  const sizeClasses = {
    sm: 'w-9 h-9 text-sm rounded-lg',
    md: 'w-11 h-11 text-base rounded-xl',
    lg: 'w-16 h-16 text-2xl rounded-2xl',
  }[size] || 'w-11 h-11 text-base rounded-xl';

  if (logoUrl && failedUrl !== logoUrl) {
    return (
      <div
        className={`${sizeClasses} shrink-0 overflow-hidden border border-slate-200 dark:border-[#24324E] bg-white flex items-center justify-center p-1.5 ${className}`}
      >
        <img
          src={logoUrl}
          alt={`${cleanName} logo`}
          loading="lazy"
          onError={() => setFailedUrl(logoUrl)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const brand = cleanName.toLowerCase();
  if (brand === 'airbnb' || brand === 'discord') {
    return (
      <div className={`${sizeClasses} shrink-0 grid place-items-center bg-white ${className}`} role="img" aria-label={cleanName + ' logo'}>
        {brand === 'airbnb'
          ? <IconBrandAirbnb className="size-3/4 text-[#ff385c]" stroke={1.6} />
          : <IconBrandDiscordFilled className="size-3/4 text-[#5865f2]" />}
      </div>
    );
  }

  return (
    <div
      style={{ backgroundColor: bg }}
      className={`${sizeClasses} shrink-0 flex items-center justify-center font-bold text-white shadow-xs select-none ${className}`}
      aria-label={`${cleanName} badge`}
    >
      {initial}
    </div>
  );
};
