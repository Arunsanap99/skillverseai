import React from 'react';
import { cn } from '../../utils/cn';

export const Badge = ({
  children,
  variant = 'brand',
  size = 'md',
  className,
  ...props
}) => {
  const baseStyles = 'inline-flex max-w-full items-center gap-1 border font-medium rounded-md select-none';

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-0.5',
  };

  const brand = 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20';
  const success = 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/20';
  const warning = 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/20';
  const error = 'bg-rose-500/10 text-rose-800 dark:text-rose-300 border-rose-500/20';
  const neutral = 'bg-app-input text-app-muted border-app-border';
  const variantStyles = {
    brand, purple: brand, indigo: brand,
    success, emerald: success,
    warning, amber: warning,
    error, rose: error, destructive: error,
    neutral, secondary: neutral,
    outline: 'border-app-border text-app-text bg-transparent',
  };

  return (
    <span
      className={cn(baseStyles, sizeStyles[size], variantStyles[variant] || neutral, className)}
      {...props}
    >
      {children}
    </span>
  );
};

