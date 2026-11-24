import * as React from "react"
import { cn } from "@/lib/utils"

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "interactive" | "glass" | "elevated" | "glow" | "retro" | "flat"
  glow?: boolean
  hover?: boolean
  floating?: boolean
  sheen?: boolean
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      variant = "default",
      glow = false,
      hover = false,
      floating = false,
      sheen = false,
      ...props
    },
    ref
  ) => {
    const variantClasses = {
      default:
        "border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] text-slate-900 dark:text-slate-100 shadow-2xs",
      interactive:
        "border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] text-slate-900 dark:text-slate-100 shadow-2xs hover:border-indigo-500/40 dark:hover:border-indigo-400/30 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer",
      glass:
        "border border-slate-200/70 dark:border-white/[0.08] bg-white/70 dark:bg-[#0C101A]/75 backdrop-blur-md text-slate-900 dark:text-slate-100 shadow-sm",
      elevated:
        "border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0E1322] text-slate-900 dark:text-slate-100 shadow-sm hover:shadow-md transition-shadow",
      glow:
        "border border-indigo-500/40 dark:border-indigo-500/30 ring-1 ring-indigo-500/20 bg-white dark:bg-[#0C101A] text-slate-900 dark:text-slate-100 shadow-[0_0_20px_rgba(99,102,241,0.08)]",
      retro:
        "border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0E131F] text-slate-900 dark:text-slate-100 shadow-[4px_4px_0px_0px_#0f172a] dark:shadow-[4px_4px_0px_0px_#ffffff] rounded-none",
      flat:
        "border border-slate-200/80 dark:border-white/[0.06] bg-slate-50/60 dark:bg-white/[0.02] text-slate-900 dark:text-slate-100",
    }

    const isRetro = variant === "retro"

    return (
      <div
        ref={ref}
        className={cn(
          "relative transition-all duration-150",
          isRetro ? "rounded-none" : "rounded-xl",
          variantClasses[variant] || variantClasses.default,
          sheen &&
            "before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-indigo-500/30 dark:before:via-white/15 before:to-transparent before:pointer-events-none",
          glow &&
            "border-indigo-500/40 ring-1 ring-indigo-500/20 shadow-[0_0_20px_rgba(99,102,241,0.08)]",
          hover &&
            "hover:border-slate-300 dark:hover:border-white/[0.18] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200",
          floating && "shadow-sm hover:shadow-md transition-shadow",
          className
        )}
        {...props}
      />
    )
  }
)
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-5 sm:p-6 pb-3", className)}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  size?: "sm" | "md" | "lg"
}

const CardTitle = React.forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ className, size = "md", ...props }, ref) => {
    const sizeClasses = {
      sm: "text-sm font-semibold",
      md: "text-base font-semibold",
      lg: "text-lg font-bold tracking-tight",
    }
    return (
      <h3
        ref={ref}
        className={cn(
          "leading-tight text-slate-900 dark:text-white tracking-tight",
          sizeClasses[size] || sizeClasses.md,
          className
        )}
        {...props}
      />
    )
  }
)
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed font-normal", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-5 sm:p-6 pt-2", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center justify-between gap-3 p-5 sm:p-6 pt-3 border-t border-slate-100 dark:border-white/[0.06]", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

const CardAction = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("shrink-0 flex items-center gap-2", className)} {...props} />
))
CardAction.displayName = "CardAction"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, CardAction }
