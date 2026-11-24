import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-indigo-600 text-white font-medium shadow-xs hover:bg-indigo-500 active:bg-indigo-700 hover:shadow-indigo-500/20 active:scale-[0.98] border border-indigo-500/30",
        primary:
          "bg-indigo-600 text-white font-medium shadow-xs hover:bg-indigo-500 active:bg-indigo-700 hover:shadow-indigo-500/20 active:scale-[0.98] border border-indigo-500/30",
        emerald:
          "bg-emerald-600 text-white font-medium shadow-xs hover:bg-emerald-500 active:bg-emerald-700 hover:shadow-emerald-500/20 active:scale-[0.98] border border-emerald-500/30",
        accent:
          "bg-emerald-600 text-white font-medium shadow-xs hover:bg-emerald-500 active:bg-emerald-700 hover:shadow-emerald-500/20 active:scale-[0.98] border border-emerald-500/30",
        destructive:
          "bg-rose-600 text-white font-medium shadow-xs hover:bg-rose-500 active:bg-rose-700 active:scale-[0.98] border border-rose-500/30",
        outline:
          "border border-slate-200/90 dark:border-white/[0.12] bg-white/60 dark:bg-transparent hover:bg-slate-100 dark:hover:bg-white/[0.05] text-slate-700 dark:text-slate-200 active:scale-[0.98]",
        secondary:
          "bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-white/[0.08] shadow-2xs active:scale-[0.98]",
        ghost:
          "bg-transparent hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-[0.98]",
        glow:
          "bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-[0_0_16px_rgba(99,102,241,0.35)] hover:shadow-[0_0_22px_rgba(99,102,241,0.5)] active:scale-[0.98] border border-indigo-400/40",
        retro:
          "border-2 border-slate-900 dark:border-white bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-none rounded-none",
        link: "text-indigo-600 dark:text-indigo-400 underline-offset-4 hover:underline p-0 h-auto bg-transparent border-0",
      },
      size: {
        xs: "h-7 px-2.5 rounded-md text-[11px] gap-1",
        sm: "h-8 px-3 rounded-lg text-xs gap-1.5",
        md: "h-9 px-3.5 rounded-lg text-xs sm:text-[13px] gap-2",
        default: "h-9 px-3.5 rounded-lg text-xs sm:text-[13px] gap-2",
        lg: "h-10 px-4.5 rounded-xl text-sm gap-2.5",
        xl: "h-12 px-6 rounded-xl text-base gap-3 font-semibold",
        icon: "h-9 w-9 p-0 rounded-lg shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  isLoading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      isLoading = false,
      leftIcon,
      rightIcon,
      asChild = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 mr-1.5" />}
        {!isLoading && leftIcon && <span className="shrink-0 mr-1.5">{leftIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0 ml-1.5">{rightIcon}</span>}
      </Comp>
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }
