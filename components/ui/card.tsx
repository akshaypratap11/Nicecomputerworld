import * as React from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      interactive = false,
      disabled = false,
      loading = false,
      children,
      tabIndex,
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <div
        ref={ref}
        tabIndex={interactive && !isDisabled ? (tabIndex ?? 0) : tabIndex}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        data-loading={loading ? "true" : undefined}
        className={cn(
          "relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-soft)]",
          "transition-[border-color,box-shadow] duration-150 ease-out",
          interactive &&
            !isDisabled &&
            "cursor-pointer hover:border-ink/30 hover:shadow-[var(--shadow-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          disabled && "pointer-events-none opacity-60",
          loading && "pointer-events-none",
          className
        )}
        {...props}
      >
        {loading ? (
          <div className="flex flex-col" aria-live="polite">
            <div className="skeleton-shimmer aspect-[16/10] w-full bg-[#ECEBE6]" />
            <div className="flex flex-col gap-3 p-5">
              <div className="skeleton-shimmer h-4 w-24 rounded-[var(--radius-control)] bg-[#ECEBE6]" />
              <div className="skeleton-shimmer h-5 w-3/4 rounded-[var(--radius-control)] bg-[#ECEBE6]" />
              <div className="skeleton-shimmer h-4 w-1/2 rounded-[var(--radius-control)] bg-[#ECEBE6]" />
            </div>
            <span className="sr-only">Loading content</span>
          </div>
        ) : (
          children
        )}
      </div>
    );
  }
);
Card.displayName = "Card";

export function CardMedia({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative aspect-[16/10] w-full overflow-hidden border-b border-line bg-[#F4F3EF]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col gap-1.5 p-5 pb-0", className)} {...props} />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-display text-lg font-semibold leading-snug text-ink", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-sm leading-relaxed text-muted", className)} {...props} />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 border-t border-line px-5 py-4",
        className
      )}
      {...props}
    />
  );
}
