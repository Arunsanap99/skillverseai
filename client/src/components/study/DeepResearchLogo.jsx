import React from 'react';

/**
 * Reusable SkillVerse Deep Research Logo:
 * Three atom-like orbital rings with a central 4-point AI sparkle.
 * Subtle orbital rotation when `animated={true}`, completely static otherwise.
 */
export const DeepResearchLogo = ({ size = 64, animated = false, className = '' }) => {
  const gradId = animated ? 'sv-dr-grad-anim' : 'sv-dr-grad-stat';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="Deep Research AI"
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="8" x2="72" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="50%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>

      {/* Orbital ring 1 */}
      <g
        style={
          animated
            ? {
                transformOrigin: '40px 40px',
                animation: 'spin 6s linear infinite',
              }
            : undefined
        }
      >
        <ellipse
          cx="40"
          cy="40"
          rx="30"
          ry="12"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          transform="rotate(-35 40 40)"
        />
      </g>

      {/* Orbital ring 2 */}
      <g
        style={
          animated
            ? {
                transformOrigin: '40px 40px',
                animation: 'spin 9s linear infinite reverse',
              }
            : undefined
        }
      >
        <ellipse
          cx="40"
          cy="40"
          rx="30"
          ry="12"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          transform="rotate(35 40 40)"
        />
      </g>

      {/* Orbital ring 3 */}
      <g
        style={
          animated
            ? {
                transformOrigin: '40px 40px',
                animation: 'spin 12s linear infinite',
              }
            : undefined
        }
      >
        <ellipse
          cx="40"
          cy="40"
          rx="30"
          ry="12"
          stroke={`url(#${gradId})`}
          strokeWidth="2.4"
          strokeOpacity="0.82"
          transform="rotate(90 40 40)"
        />
      </g>

      {/* Central 4-point AI sparkle */}
      <path
        d="M40 27C40.7 34.4 45.6 39.3 53 40C45.6 40.7 40.7 45.6 40 53C39.3 45.6 34.4 40.7 27 40C34.4 39.3 39.3 34.4 40 27Z"
        fill={`url(#${gradId})`}
      />
      <circle cx="40" cy="40" r="2.2" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
};
