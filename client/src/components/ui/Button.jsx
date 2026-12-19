import React from 'react';
import { cn } from '../../utils/cn';
import { GlobalLoader } from '../common/GlobalLoader';
import { Slot } from '@radix-ui/react-slot';

export const Button = React.forwardRef(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      icon,
      leftIcon,
      rightIcon,
      isLoading = false,
      asChild = false,
      glow = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseClasses =
      'inline-flex max-w-full items-center justify-center text-center leading-tight font-medium transition-colors duration-150 [&>svg]:shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none select-none cursor-pointer';

    const primary = 'bg-primary text-primary-foreground hover:bg-indigo-700 active:bg-indigo-800 font-semibold shadow-[0_1px_2px_rgba(31,30,109,0.12)]';
    const sizeClasses = {
      xs: 'text-xs min-h-7 px-2.5 rounded-md gap-1',
      sm: 'text-[13px] min-h-9 py-1.5 px-3 rounded-lg gap-1.5',
      md: 'text-sm min-h-10 py-2 px-4 rounded-lg gap-2',
      default: 'text-sm min-h-10 py-2 px-4 rounded-lg gap-2',
      lg: 'text-sm min-h-11 py-2.5 px-5 rounded-lg gap-2',
      xl: 'text-base min-h-12 py-3 px-6 rounded-xl gap-2 font-semibold',
      icon: 'h-9 w-9 p-0 rounded-lg shrink-0',
      'icon-sm': 'h-7 w-7 p-0 rounded-md shrink-0',
      'icon-lg': 'h-10 w-10 p-0 rounded-xl shrink-0',
    };

    const variantClasses = {
      primary,
      default: primary,

      emerald: 'bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white font-semibold',
      accent: primary,
      secondary: 'bg-app-input text-app-text hover:bg-app-hover hover:text-purple-primary',
      outline: 'bg-app-card text-app-text border border-slate-300 dark:border-[#3A4967] hover:bg-app-input hover:border-indigo-400',
      ghost: 'bg-transparent text-app-muted hover:bg-app-hover hover:text-app-text',
      danger: 'bg-rose-700 hover:bg-rose-800 active:bg-rose-900 text-white font-medium',
      destructive: 'bg-rose-700 hover:bg-rose-800 active:bg-rose-900 text-white font-medium',
      glow: primary + ' shadow-md shadow-indigo-900/15',

      // Retro Arcade Style (8-bit hard drop shadow with press offset)
      retro:
        'border-2 border-slate-900 dark:border-white bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-none rounded-none',
      'retro-indigo':
        'border-2 border-slate-900 dark:border-white bg-indigo-500 hover:bg-indigo-400 text-white font-bold shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-none rounded-none',
      'retro-emerald':
        'border-2 border-slate-900 dark:border-white bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-none rounded-none',

      // Inline Link
      link: 'text-purple-primary underline-offset-4 hover:underline p-0 h-auto min-h-0 bg-transparent border-0',
    };

    const startIcon = leftIcon || icon;
    const Comp = asChild ? Slot : 'button';

    return (
      <Comp
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          baseClasses,
          sizeClasses[size] || sizeClasses.md,
          variantClasses[glow && variant === 'primary' ? 'glow' : variant] || variantClasses.primary,
          className
        )}
        {...props}
      >
        {isLoading && <GlobalLoader variant="button" inline />}
        {!isLoading && startIcon && <span className="shrink-0">{startIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </Comp>
    );
  }
);

Button.displayName = 'Button';
export default Button;
