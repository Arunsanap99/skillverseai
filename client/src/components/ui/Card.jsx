import React from 'react';
import { cn } from '../../utils/cn';

/**
 * SkillVerse AI — Enhanced Card System
 * Supports clean modern SaaS styles, subtle elevation, glassmorphism,
 * micro-interactions, and optional Retro 8-bit styling.
 */
export const Card = ({
  className,
  variant = 'default',
  glow = false,
  hover = false,
  floating = false,
  sheen = false,
  children,
  ...props
}) => {
  const variantClasses = {
    // Standard Enterprise Clean Card
    default:
      'border border-slate-200/90 dark:border-[#34435E] bg-white dark:bg-[#161E32] text-slate-900 dark:text-[#F4F6FC] shadow-2xs',

    // Interactive Card with subtle hover lift and border transition
    interactive:
      'border border-slate-200/90 dark:border-[#34435E] bg-white dark:bg-[#161E32] text-slate-900 dark:text-[#F4F6FC] shadow-2xs hover:border-indigo-500/40 dark:hover:border-[#748BFF] dark:hover:bg-[#23314D]/60 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer',

    // Glassmorphism with subtle backdrop blur
    glass:
      'border border-slate-200/70 dark:border-[#34435E] bg-white/70 dark:bg-[#161E32]/85 backdrop-blur-md text-slate-900 dark:text-[#F4F6FC] shadow-sm',

    // Elevated Card with prominent soft shadow
    elevated:
      'border border-slate-200/80 dark:border-[#34435E] bg-white dark:bg-[#1B243C] text-slate-900 dark:text-[#F4F6FC] shadow-sm hover:shadow-md transition-shadow',

    // Subtle Active Ring
    glow:
      'border border-indigo-500/40 dark:border-[#748BFF] ring-1 ring-indigo-500/20 dark:ring-[#748BFF]/25 bg-white dark:bg-[#161E32] text-slate-900 dark:text-[#F4F6FC] shadow-sm',

    // Retro Arcade 8-Bit Card
    retro:
      'border-2 border-slate-900 dark:border-[#34435E] bg-white dark:bg-[#161E32] text-slate-900 dark:text-[#F4F6FC] shadow-[4px_4px_0px_0px_#0f172a] dark:shadow-[4px_4px_0px_0px_#748BFF] rounded-none',

    // Minimal Flat Card
    flat:
      'border border-slate-200/80 dark:border-[#34435E] bg-slate-50/60 dark:bg-[#1B243C] text-slate-900 dark:text-[#F4F6FC]',
  };

  const isRetro = variant === 'retro';

  return (
    <div
      className={cn(
        'relative text-app-text transition-all duration-150',
        isRetro ? 'rounded-none' : 'rounded-xl',
        variantClasses[variant] || variantClasses.default,
        sheen &&
          'before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-indigo-500/30 dark:before:via-white/15 before:to-transparent before:pointer-events-none',
        glow &&
          'border-indigo-500/40 ring-1 ring-indigo-500/20 shadow-[0_0_20px_rgba(99,102,241,0.08)]',
        hover &&
          'hover:border-slate-300 dark:hover:border-white/[0.18] hover:-translate-y-[2px] hover:shadow-md transition-all duration-200 ease-out',
        floating && 'shadow-sm hover:shadow-md transition-shadow',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ className, children, ...props }) => (
  <div
    className={cn(
      'p-5 sm:p-6 pb-3 flex flex-col space-y-1.5 border-b border-transparent',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const CardTitle = ({ className, size = 'md', children, ...props }) => {
  const sizeClasses = {
    sm: 'text-sm font-semibold',
    md: 'text-base font-semibold',
    lg: 'text-lg font-bold tracking-tight',
  };

  return (
    <h3
      className={cn(
        'leading-tight text-slate-900 dark:text-white tracking-tight',
        sizeClasses[size] || sizeClasses.md,
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
};

export const CardDescription = ({ className, children, ...props }) => (
  <p
    className={cn(
      'text-xs sm:text-[13px] text-slate-500 dark:text-[#B4BFD6] leading-relaxed font-normal',
      className
    )}
    {...props}
  >
    {children}
  </p>
);

export const CardContent = ({ className, children, ...props }) => (
  <div className={cn('p-5 sm:p-6 pt-2', className)} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ className, children, ...props }) => (
  <div
    className={cn(
      'p-5 sm:p-6 pt-3 border-t border-slate-100 dark:border-[#34435E] flex items-center justify-between gap-3',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const CardAction = ({ className, children, ...props }) => (
  <div className={cn('shrink-0 flex items-center gap-2', className)} {...props}>
    {children}
  </div>
);

export default Card;
