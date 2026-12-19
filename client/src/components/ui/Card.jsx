import React from 'react';
import { cn } from '../../utils/cn';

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
    default: 'border border-app-border bg-app-card shadow-[0_1px_2px_rgba(15,23,42,0.035)] dark:shadow-none',
    interactive: 'border border-app-border bg-app-card hover:border-indigo-400 dark:hover:border-indigo-400/60 hover:shadow-sm cursor-pointer',
    glass: 'border border-app-border bg-app-navbar backdrop-blur-md shadow-sm',
    elevated: 'border border-app-border bg-app-card shadow-md dark:shadow-black/20',
    glow: 'border border-indigo-500/40 bg-app-card ring-1 ring-indigo-500/10',

    // Retro Arcade 8-Bit Card
    retro:
      'border-2 border-slate-900 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-900 dark:text-[#F4F6FC] shadow-[4px_4px_0px_0px_#0f172a] dark:shadow-[4px_4px_0px_0px_#748BFF] rounded-none',

    // Minimal Flat Card
    flat:
      'border border-slate-200/80 dark:border-[#24324E] bg-slate-50/60 dark:bg-[#151E35] text-slate-900 dark:text-[#F4F6FC]',
  };

  const isRetro = variant === 'retro';

  return (
    <div
      className={cn(
        'relative min-w-0 text-app-text transition-colors duration-150',
        isRetro ? 'rounded-none' : 'rounded-xl',
        variantClasses[variant] || variantClasses.default,
        sheen &&
          'before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-indigo-500/30 dark:before:via-white/15 before:to-transparent before:pointer-events-none',
        glow &&
          'border-indigo-500/40 ring-1 ring-indigo-500/10 shadow-sm',
        hover &&
          'hover:border-indigo-400/60 hover:shadow-sm',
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
      'px-4 pt-4 pb-3 sm:px-5 sm:pt-5 flex flex-col gap-1',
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
        'leading-tight text-app-text tracking-tight',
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
      'text-sm text-app-muted leading-relaxed font-normal',
      className
    )}
    {...props}
  >
    {children}
  </p>
);

export const CardContent = ({ className, children, ...props }) => (
  <div className={cn('px-4 sm:px-5 pt-2 pb-4 sm:pb-5', className)} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ className, children, ...props }) => (
  <div
    className={cn(
      'px-4 sm:px-5 py-3 border-t border-app-border flex flex-wrap items-center justify-between gap-3',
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
