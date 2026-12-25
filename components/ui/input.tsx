import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      className,
      containerClassName,
      label,
      helperText,
      error,
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      type = "text",
      required,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const helperId = `${inputId}-helper`;
    const errorId = `${inputId}-error`;
    const isDisabled = Boolean(disabled || loading);

    const describedBy = [
      error ? errorId : null,
      !error && helperText ? helperId : null,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={cn("flex w-full flex-col gap-1.5", containerClassName)}>
        {label ? (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-ink"
          >
            {label}
            {required ? (
              <span className="ml-0.5 text-[#991B1B]" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
        ) : null}

        <div className="relative flex items-center">
          {leftIcon ? (
            <span
              className="pointer-events-none absolute left-3 inline-flex text-muted"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            type={type}
            required={required}
            disabled={isDisabled}
            aria-invalid={error ? "true" : undefined}
            aria-busy={loading || undefined}
            aria-describedby={describedBy || undefined}
            data-loading={loading ? "true" : undefined}
            className={cn(
              "h-11 w-full rounded-[var(--radius-control)] border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/80",
              "transition-colors duration-150 ease-out",
              error
                ? "border-[#991B1B] hover:border-[#7F1D1D] focus-visible:outline-[#991B1B]"
                : "border-line hover:border-ink/40 focus-visible:border-accent focus-visible:outline-accent",
              "focus-visible:outline-2 focus-visible:outline-offset-0",
              "disabled:cursor-not-allowed disabled:bg-[#F3F2EE] disabled:text-muted disabled:opacity-80",
              Boolean(leftIcon) && "pl-10",
              Boolean(rightIcon || loading) && "pr-10",
              className
            )}
            {...props}
          />

          {loading ? (
            <span
              className="pointer-events-none absolute right-3 inline-flex text-muted"
              aria-hidden="true"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
            </span>
          ) : rightIcon ? (
            <span
              className="pointer-events-none absolute right-3 inline-flex text-muted"
              aria-hidden="true"
            >
              {rightIcon}
            </span>
          ) : null}
        </div>

        {error ? (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#991B1B]">
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className="text-xs text-muted">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
