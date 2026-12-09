import React from 'react';
import { cn } from '../../utils/cn';
import { Loader2 } from 'lucide-react';
import { Slot } from '@radix-ui/react-slot';

/**
 * SkillVerse AI — Enhanced Button Component
 * Supports Smooth SaaS styling, active micro-interactions, loading states,
 * and optional Retro Arcade styling.
 */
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
      'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none select-none cursor-pointer';

    const sizeClasses = {
      xs: 'text-[11px] h-7 px-2.5 rounded-md gap-1',
      sm: 'text-xs h-8 px-3 rounded-lg gap-1.5',
      md: 'text-xs sm:text-[13px] h-9 px-3.5 rounded-lg gap-2',
      default: 'text-xs sm:text-[13px] h-9 px-3.5 rounded-lg gap-2',
      lg: 'text-sm h-10 px-4.5 rounded-xl gap-2.5',
      xl: 'text-base h-12 px-6 rounded-xl gap-3 font-semibold',
      icon: 'h-9 w-9 p-0 rounded-lg shrink-0',
      'icon-sm': 'h-7 w-7 p-0 rounded-md shrink-0',
      'icon-lg': 'h-10 w-10 p-0 rounded-xl shrink-0',
    };

    const variantClasses = {
      // Primary Brand Action (#536DFE / #748BFF in Midnight Navy Dark Theme)
      primary:
        'bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 dark:bg-[#536DFE] dark:hover:bg-[#748BFF] dark:active:bg-[#536DFE] text-white dark:text-[#F4F6FC] font-medium shadow-xs active:scale-[0.98] border border-indigo-500/30 dark:border-[#748BFF]/40',
      default:
        'bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 dark:bg-[#536DFE] dark:hover:bg-[#748BFF] dark:active:bg-[#536DFE] text-white dark:text-[#F4F6FC] font-medium shadow-xs active:scale-[0.98] border border-indigo-500/30 dark:border-[#748BFF]/40',

      // Vibrant Emerald Accent
      emerald:
        'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-medium shadow-xs hover:shadow-emerald-500/20 active:scale-[0.98] border border-emerald-500/30',
      accent:
        'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-medium shadow-xs hover:shadow-emerald-500/20 active:scale-[0.98] border border-emerald-500/30',

      // Secondary Neutral Surface
      secondary:
        'bg-slate-100 hover:bg-slate-200/80 dark:bg-[#1B243C] dark:hover:bg-[#23314D] text-slate-800 dark:text-[#F4F6FC] border border-slate-200/90 dark:border-[#34435E] shadow-2xs active:scale-[0.98]',

      // Subtle Outline
      outline:
        'border border-slate-200/90 dark:border-[#34435E] bg-white/60 dark:bg-transparent hover:bg-slate-100 dark:hover:bg-[#23314D] text-slate-700 dark:text-[#F4F6FC] active:scale-[0.98]',

      // Minimal Ghost
      ghost:
        'bg-transparent hover:bg-slate-100 dark:hover:bg-[#23314D] text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-[#F4F6FC] active:scale-[0.98]',

      // Danger / Destructive
      danger:
        'bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-medium shadow-xs active:scale-[0.98] border border-rose-500/30',
      destructive:
        'bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-medium shadow-xs active:scale-[0.98] border border-rose-500/30',

      // Smooth Luminous Glow
      glow:
        'bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-[0_0_16px_rgba(99,102,241,0.35)] hover:shadow-[0_0_22px_rgba(99,102,241,0.5)] active:scale-[0.98] border border-indigo-400/40',

      // Retro Arcade Style (8-bit hard drop shadow with press offset)
      retro:
        'border-2 border-slate-900 dark:border-white bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-none rounded-none',
      'retro-indigo':
        'border-2 border-slate-900 dark:border-white bg-indigo-500 hover:bg-indigo-400 text-white font-bold shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-none rounded-none',
      'retro-emerald':
        'border-2 border-slate-900 dark:border-white bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-none rounded-none',

      // Inline Link
      link: 'text-indigo-600 dark:text-indigo-400 underline-offset-4 hover:underline p-0 h-auto bg-transparent border-0',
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
        {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
        {!isLoading && startIcon && <span className="shrink-0">{startIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </Comp>
    );
  }
);

Button.displayName = 'Button';
export default Button;
