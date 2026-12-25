import * as React from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  placeholder?: string;
  options?: SelectOption[];
  loading?: boolean;
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      id,
      className,
      containerClassName,
      label,
      helperText,
      error,
      placeholder,
      options,
      loading = false,
      disabled,
      required,
      children,
      defaultValue,
      value,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    const helperId = `${selectId}-helper`;
    const errorId = `${selectId}-error`;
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
            htmlFor={selectId}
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
          <select
            ref={ref}
            id={selectId}
            required={required}
            disabled={isDisabled}
            value={value}
            defaultValue={
              value === undefined && defaultValue === undefined && placeholder
                ? ""
                : defaultValue
            }
            aria-invalid={error ? "true" : undefined}
            aria-busy={loading || undefined}
            aria-describedby={describedBy || undefined}
            data-loading={loading ? "true" : undefined}
            className={cn(
              "h-11 w-full appearance-none rounded-[var(--radius-control)] border bg-surface pl-3.5 pr-10 text-sm text-ink",
              "transition-colors duration-150 ease-out",
              error
                ? "border-[#991B1B] hover:border-[#7F1D1D] focus-visible:outline-[#991B1B]"
                : "border-line hover:border-ink/40 focus-visible:border-accent focus-visible:outline-accent",
              "focus-visible:outline-2 focus-visible:outline-offset-0",
              "disabled:cursor-not-allowed disabled:bg-[#F3F2EE] disabled:text-muted disabled:opacity-80",
              className
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options
              ? options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <span
            className="pointer-events-none absolute right-3 inline-flex text-muted"
            aria-hidden="true"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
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

Select.displayName = "Select";
