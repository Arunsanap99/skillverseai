import React, { useEffect, useId, useState } from 'react';
import { cn } from '../../utils/cn';

const VARIANT_SIZE_CLASSES = {
  page: 'w-10 h-10 sm:w-12 sm:h-12', // 40px mobile, 48px desktop
  ai: 'w-14 h-14', // 56px AI generation
  section: 'w-9 h-9', // 36px sections
  card: 'w-8 h-8', // 32px cards
  button: 'w-[18px] h-[18px]', // 18px buttons
  mobile: 'w-10 h-10', // 40px mobile
};

/**
 * Reusable SkillVerse GlobalLoader component.
 * Animates only the outer gradient arc while keeping the central open book stationary.
 */
export const GlobalLoader = ({
  variant = 'section',
  size,
  message = '',
  showMessage,
  fullPage = false,
  inline = false,
  show = true,
  delayMs = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [visible, setVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (!show) {
      setVisible(false);
      return;
    }
    if (delayMs <= 0) {
      setVisible(true);
      return;
    }
    const timer = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [show, delayMs]);

  if (!show || !visible) return null;

  const arcGradId = `sv-arc-${uid}`;
  const leftGradId = `sv-left-${uid}`;
  const rightGradId = `sv-right-${uid}`;
  const sizeCls = size ? '' : VARIANT_SIZE_CLASSES[variant] || VARIANT_SIZE_CLASSES.section;
  const shouldShowText = Boolean(message) && (showMessage ?? variant === 'ai');

  const svgNode = (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={size ? { width: `${size}px`, height: `${size}px` } : undefined}
      className={cn('shrink-0', sizeCls)}
    >
      <defs>
        <linearGradient id={arcGradId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="55%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id={leftGradId} x1="16" y1="24" x2="32" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B794F4" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id={rightGradId} x1="32" y1="24" x2="48" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <circle
        cx="32"
        cy="32"
        r="26"
        stroke={`url(#${arcGradId})`}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray="122 42"
        className="sv-global-loader-arc"
      />
      <path
        d="M16 24.5C21.5 24.5 27.5 26.8 32 30.8V44C27.2 40.3 21.6 38.4 16 38.4V24.5Z"
        fill={`url(#${leftGradId})`}
      />
      <path
        d="M48 24.5C42.5 24.5 36.5 26.8 32 30.8V44C36.8 40.3 42.4 38.4 48 38.4V24.5Z"
        fill={`url(#${rightGradId})`}
      />
    </svg>
  );

  if (inline || variant === 'button') {
    return (
      <span
        role="status"
        aria-live="polite"
        aria-label={message || 'Loading'}
        className={cn('inline-flex items-center justify-center shrink-0', className)}
      >
        <style>{`
          .sv-global-loader-arc {
            transform-box: view-box;
            transform-origin: 32px 32px;
            animation: sv-gl-spin 1.35s linear infinite;
          }
          @keyframes sv-gl-spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @media (prefers-reduced-motion: reduce) {
            .sv-global-loader-arc { animation: none !important; }
          }
        `}</style>
        {svgNode}
      </span>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message || 'Loading'}
      className={cn(
        'flex flex-col items-center justify-center text-center select-none',
        fullPage ? 'min-h-[60vh] w-full' : 'py-3',
        shouldShowText ? 'gap-2.5' : '',
        className
      )}
    >
      <style>{`
        .sv-global-loader-arc {
          transform-box: view-box;
          transform-origin: 32px 32px;
          animation: sv-gl-spin 1.35s linear infinite;
        }
        @keyframes sv-gl-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .sv-global-loader-arc { animation: none !important; }
        }
      `}</style>
      {svgNode}
      {shouldShowText && (
        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 max-w-xs leading-snug">
          {message}
        </p>
      )}
      <span className="sr-only">{message || 'Loading'}</span>
    </div>
  );
};

export default GlobalLoader;
