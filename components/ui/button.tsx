import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0A0A0D] border border-[#0A0A0D] text-white hover:bg-[#1F1F24] active:bg-[#050507]",
  secondary:
    "bg-[#0A0A0D] border border-[#0A0A0D] text-white hover:bg-[#1F1F24] active:bg-[#050507]",
  outline:
    "bg-[#0A0A0D] border border-[#0A0A0D] text-white hover:bg-[#1F1F24] active:bg-[#050507]",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-[#F5F5F5] active:bg-[#EDEDED]",
  danger:
    "bg-[#991B1B] text-white border border-[#991B1B] hover:bg-[#7F1D1D] hover:border-[#7F1D1D] active:bg-[#7F1D1D]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-base gap-2",
  icon: "h-11 w-11 p-0",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-[10px] font-semibold whitespace-nowrap select-none",
    "transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-px hover:shadow-[0_8px_18px_-8px_rgba(0,0,0,0.45)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:pointer-events-none disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && "w-full",
    className
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      loadingText,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-loading={loading ? "true" : undefined}
        className={buttonVariants({ variant, size, fullWidth, className })}
        {...props}
      >
        {loading ? (
          <>
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin"
              aria-hidden="true"
            />
            {size === "icon" ? (
              <span className="sr-only">{loadingText ?? "Loading"}</span>
            ) : (
              <span>{loadingText ?? children}</span>
            )}
          </>
        ) : (
          <>
            {leftIcon ? (
              <span className="inline-flex shrink-0" aria-hidden="true">
                {leftIcon}
              </span>
            ) : null}
            {children}
            {rightIcon ? (
              <span className="inline-flex shrink-0" aria-hidden="true">
                {rightIcon}
              </span>
            ) : null}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
