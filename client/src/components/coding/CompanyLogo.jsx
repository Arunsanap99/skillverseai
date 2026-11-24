import React from 'react';

/**
 * CompanyLogo
 * Clean, authentic company marks matching the user reference screenshots.
 * Full Light & Dark theme support.
 */
export const CompanyLogo = ({ name, letter, className = '' }) => {
  const norm = (name || '').toLowerCase().trim();

  // Capgemini: Authentic blue spade emblem on white tile (Screenshot 1)
  if (norm === 'capgemini') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1 flex-shrink-0 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" className="w-5 h-5" fill="#0070ad">
          <path d="M50 8 C42 22 20 45 20 62 C20 78 33 90 48 90 C50 90 50 86 48 84 C40 84 36 78 36 70 C36 56 50 40 50 40 C50 40 64 56 64 70 C64 78 60 84 52 84 C50 86 50 90 52 90 C67 90 80 78 80 62 C80 45 58 22 50 8 Z" />
          <path d="M47 88 L44 96 L56 96 L53 88 Z" />
        </svg>
      </div>
    );
  }

  // Amazon: Clean black 'a' with smile arrow on white tile (Screenshot 3)
  if (norm === 'amazon') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1 flex-shrink-0 shadow-xs ${className}`}>
        <div className="relative flex flex-col items-center">
          <span className="font-bold text-slate-900 text-lg font-sans tracking-tighter leading-none">
            a
          </span>
          <svg viewBox="0 0 40 10" className="w-4 h-1.5 -mt-0.5">
            <path
              d="M 4 2 Q 20 9 36 3"
              fill="none"
              stroke="#FF9900"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  // AMD: Bold black AMD on white tile (Screenshot 3)
  if (norm === 'amd') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-extrabold text-black text-[10px] tracking-tight">AMD</span>
      </div>
    );
  }

  // Accenture: Purple '>' symbol on white tile (Screenshot 3)
  if (norm === 'accenture') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-extrabold text-[#A100FF] text-xl leading-none">&gt;</span>
      </div>
    );
  }

  // Adobe: Red 'A' on white tile (Screenshot 3)
  if (norm === 'adobe') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs ${className}`}>
        <svg viewBox="0 0 100 100" className="w-5 h-5" fill="#eb1000">
          <polygon points="0,0 38,100 0,100" />
          <polygon points="100,0 62,100 100,100" />
          <polygon points="50,42 68,90 48,90 41,72 59,72" />
        </svg>
      </div>
    );
  }

  // Airbnb: Coral Bélo symbol on white tile (Screenshot 3)
  if (norm === 'airbnb') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs ${className}`}>
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="#FF5A5F">
          <path d="M16 1c-4.4 0-8 3.6-8 8 0 4.2 3.6 9.6 8 16 4.4-6.4 8-11.8 8-16 0-4.4-3.6-8-8-8zm0 12c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4z" />
        </svg>
      </div>
    );
  }

  // Airtel
  if (norm === 'airtel') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-red-600 text-[11px] lowercase tracking-tighter">airtel</span>
      </div>
    );
  }

  // Alibaba
  if (norm === 'alibaba') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-[#FF6A00] text-xs">阿里</span>
      </div>
    );
  }

  // Activision
  if (norm === 'activision') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-black border border-slate-700 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-black text-white text-[9px] tracking-wider uppercase font-mono">ACT</span>
      </div>
    );
  }

  // American Express
  if (norm === 'american express' || norm === 'amex') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-[#006FCF] flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-white text-[8px] tracking-tight uppercase font-mono">AMEX</span>
      </div>
    );
  }

  // Aon
  if (norm === 'aon') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-extrabold text-[#E11400] text-xs">AON</span>
      </div>
    );
  }

  // Google
  if (norm === 'google') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs ${className}`}>
        <svg viewBox="0 0 24 24" className="w-4 h-4">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
          <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
        </svg>
      </div>
    );
  }

  // Microsoft
  if (norm === 'microsoft') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs ${className}`}>
        <div className="grid grid-cols-2 gap-0.5 w-4 h-4">
          <div className="bg-[#f25022]" />
          <div className="bg-[#7fba00]" />
          <div className="bg-[#00a4ef]" />
          <div className="bg-[#ffb900]" />
        </div>
      </div>
    );
  }

  // Meta / Facebook (Authentic Meta Logo)
  if (norm === 'meta' || norm === 'facebook') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white dark:bg-[#121826] border border-slate-200/90 dark:border-white/[0.08] flex items-center justify-center p-1 flex-shrink-0 shadow-2xs ${className}`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#0081FB">
          <path d="M16.98 6c-1.65 0-3.08.79-4.98 2.87C10.1 6.79 8.67 6 7.02 6 3.6 6 1 8.79 1 12.35 1 15.8 3.5 18 6.8 18c1.8 0 3.37-.88 5.2-3.05 1.83 2.17 3.4 3.05 5.2 3.05 3.3 0 5.8-2.2 5.8-5.65C23 8.79 20.4 6 16.98 6zm-10.18 9.9c-2.12 0-3.8-1.57-3.8-3.55 0-2.07 1.7-3.65 3.82-3.65 1.25 0 2.37.64 3.82 2.39-1.42 1.94-2.58 4.81-3.84 4.81zm10.38 0c-1.26 0-2.42-2.87-3.84-4.81 1.45-1.75 2.57-2.39 3.82-2.39 2.12 0 3.82 1.58 3.82 3.65 0 1.98-1.68 3.55-3.8 3.55z" />
        </svg>
      </div>
    );
  }

  // Apple
  if (norm === 'apple') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white dark:bg-[#121826] border border-slate-200/90 dark:border-white/[0.08] flex items-center justify-center p-1 flex-shrink-0 shadow-2xs ${className}`}>
        <svg viewBox="0 0 170 170" className="w-4 h-4 fill-slate-900 dark:fill-white">
          <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.74 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.04-7.67-7.81-11.96-14.34-5.75-8.91-10.15-18.9-13.2-29.98-3.04-11.08-4.57-21.73-4.57-31.95 0-14.74 3.8-27.18 11.39-37.33 7.6-10.15 17.39-15.34 29.38-15.57 4.12 0 9.07 1.15 14.86 3.44 5.79 2.29 9.54 3.48 11.25 3.56 1.48 0 5.46-1.28 11.96-3.84 6.5-2.56 12.06-3.6 16.68-3.12 12.06 1.25 21.6 6.04 28.62 14.37-10.45 6.38-15.54 15.22-15.27 26.52.27 8.91 3.57 16.32 9.9 22.23 6.33 5.91 13.88 9.32 22.65 10.23-2.16 6.42-4.8 12.92-7.92 19.5zM119.22 33.56c0-6.19 2.23-12.08 6.7-17.67 4.47-5.59 10.12-9.35 16.95-11.28.37 1.11.55 2.14.55 3.09 0 6.19-2.27 12.18-6.81 17.96-4.54 5.78-10.27 9.47-17.19 11.08-.13-1.05-.2-2.11-.2-3.18z" />
        </svg>
      </div>
    );
  }

  // Netflix
  if (norm === 'netflix') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-black border border-slate-800 flex items-center justify-center p-1 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-extrabold text-[#E50914] text-lg font-serif">N</span>
      </div>
    );
  }

  // Uber
  if (norm === 'uber') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-black border border-slate-800 flex items-center justify-center p-1 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-white text-xs tracking-tight">Uber</span>
      </div>
    );
  }

  // Twitter / X
  if (norm === 'twitter' || norm === 'x') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-black border border-slate-800 flex items-center justify-center p-1 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-white text-sm">𝕏</span>
      </div>
    );
  }

  // Nvidia
  if (norm === 'nvidia') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-black border border-slate-800 flex items-center justify-center p-1 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-[#76B900] text-[11px] font-mono">NV</span>
      </div>
    );
  }

  // Cisco
  if (norm === 'cisco') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-[#049FD9] text-[10px] tracking-tight">CISCO</span>
      </div>
    );
  }

  // Oracle
  if (norm === 'oracle') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-[#C74634] flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-white text-[10px] tracking-widest uppercase">ORC</span>
      </div>
    );
  }

  // Goldman Sachs
  if (norm === 'goldman sachs') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-[#7399C6] flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-white text-[10px]">GS</span>
      </div>
    );
  }

  // Bloomberg
  if (norm === 'bloomberg') {
    return (
      <div className={`w-9 h-9 rounded-lg bg-black border border-slate-800 flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-bold text-white text-xs font-serif">B</span>
      </div>
    );
  }

  // Stripe
  if (norm === 'stripe') {
    return (
      <div className={`w-9 h-9 rounded-xl bg-[#635BFF] flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-black text-white text-xs font-serif tracking-tighter">S</span>
      </div>
    );
  }

  // Spotify
  if (norm === 'spotify') {
    return (
      <div className={`w-9 h-9 rounded-xl bg-[#1DB954] flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs ${className}`}>
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="white">
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
        </svg>
      </div>
    );
  }

  // LinkedIn
  if (norm === 'linkedin') {
    return (
      <div className={`w-9 h-9 rounded-xl bg-[#0A66C2] flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-extrabold text-white text-xs font-sans tracking-tight">in</span>
      </div>
    );
  }

  // Salesforce
  if (norm === 'salesforce') {
    return (
      <div className={`w-9 h-9 rounded-xl bg-[#00A1E0] flex items-center justify-center p-0.5 flex-shrink-0 shadow-xs ${className}`}>
        <span className="font-extrabold text-white text-[9px] uppercase tracking-tighter">SFDC</span>
      </div>
    );
  }

  // Clean monogram matching modern theme palette
  const displayChar = (letter || name?.charAt(0) || '?').toUpperCase();
  return (
    <div
      className={`w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#101524] border border-slate-200/90 dark:border-white/[0.08] flex items-center justify-center font-sans font-semibold text-xs text-slate-800 dark:text-slate-200 shadow-2xs flex-shrink-0 ${className}`}
    >
      {displayChar}
    </div>
  );
};

export default CompanyLogo;
