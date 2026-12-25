import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "outline"
  | "warning"
  | "danger";

export type BadgeSize = "sm" | "md";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  interactive?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-[#F5F5F5] text-ink border-[#E5E5E5]",
  accent: "bg-[#F5F5F5] text-ink border-[#D4D4D4]",
  outline: "bg-white text-muted border-line",
  warning: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
};

const dotClasses: Record<BadgeVariant, string> = {
  neutral: "bg-[#525252]",
  accent: "bg-[#15803D]",
  outline: "bg-[#737373]",
  warning: "bg-[#B45309]",
  danger: "bg-[#B91C1C]",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "h-6 px-2 text-xs gap-1.5",
  md: "h-7 px-2.5 text-xs font-medium gap-1.5",
};

export function Badge({
  className,
  variant = "neutral",
  size = "md",
  dot = false,
  interactive = false,
  disabled = false,
  loading = false,
  children,
  tabIndex,
  ...props
}: BadgeProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <span
      tabIndex={interactive && !isDisabled ? (tabIndex ?? 0) : tabIndex}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      data-loading={loading ? "true" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center rounded-[var(--radius-control)] border font-medium whitespace-nowrap",
        "transition-colors duration-150 ease-out",
        variantClasses[variant],
        sizeClasses[size],
        interactive &&
          !isDisabled &&
          "cursor-pointer hover:border-ink/40 hover:bg-[#EAE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        isDisabled && "opacity-55 cursor-not-allowed",
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
      ) : dot ? (
        <span
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClasses[variant])}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}
