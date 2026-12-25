import * as React from "react";
import { cn } from "@/lib/cn";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** When false, renders children instead of the placeholder block. */
  loading?: boolean;
  /** Pauses shimmer and dims the placeholder to represent an inactive slot. */
  disabled?: boolean;
  /** Enables subtle border highlight on hover/focus (e.g. selectable placeholder slots). */
  interactive?: boolean;
  shape?: "control" | "card" | "pill";
}

const shapeClasses = {
  control: "rounded-[var(--radius-control)]",
  card: "rounded-[var(--radius-card)]",
  pill: "rounded-full",
};

export function Skeleton({
  className,
  loading = true,
  disabled = false,
  interactive = false,
  shape = "control",
  children,
  tabIndex,
  ...props
}: SkeletonProps) {
  if (!loading) {
    return <>{children}</>;
  }

  return (
    <div
      aria-busy={!disabled || undefined}
      aria-disabled={disabled || undefined}
      tabIndex={interactive && !disabled ? (tabIndex ?? 0) : tabIndex}
      className={cn(
        "border border-transparent bg-[#ECEBE6]",
        shapeClasses[shape],
        !disabled && "skeleton-shimmer",
        disabled && "opacity-55",
        interactive &&
          !disabled &&
          "cursor-wait transition-colors duration-150 hover:border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        className
      )}
      {...props}
    />
  );
}

export function SkeletonText({
  lines = 3,
  disabled = false,
  className,
}: {
  lines?: number;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          disabled={disabled}
          className={cn(
            "h-3.5",
            idx === lines - 1 ? "w-2/3" : "w-full"
          )}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({
  disabled = false,
  className,
}: {
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface",
        disabled && "opacity-60",
        className
      )}
      aria-busy={!disabled || undefined}
      aria-disabled={disabled || undefined}
    >
      <Skeleton
        disabled={disabled}
        shape="card"
        className="aspect-square w-full rounded-none border-b border-line"
      />
      <div className="flex flex-col gap-3 p-5">
        <Skeleton disabled={disabled} className="h-5 w-20" />
        <Skeleton disabled={disabled} className="h-5 w-3/4" />
        <SkeletonText lines={2} disabled={disabled} />
      </div>
    </div>
  );
}
