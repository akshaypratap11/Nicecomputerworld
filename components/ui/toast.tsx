"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type ToastVariant = "default" | "accent" | "error" | "loading";

export interface ToastData {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  disabled?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  toast: (options: Omit<ToastData, "id">) => string;
  dismiss: (id: string) => void;
  update: (id: string, patch: Partial<Omit<ToastData, "id">>) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return ctx;
}

const variantStyles: Record<
  ToastVariant,
  { border: string; iconClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  default: {
    border: "border-line",
    iconClass: "text-muted",
    Icon: Info,
  },
  accent: {
    border: "border-[#C7DDD6]",
    iconClass: "text-accent",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-[#F3C6C6]",
    iconClass: "text-[#991B1B]",
    Icon: AlertCircle,
  },
  loading: {
    border: "border-line",
    iconClass: "text-accent animate-spin",
    Icon: Loader2,
  },
};

export interface ToastItemProps {
  item: ToastData;
  onDismiss?: (id: string) => void;
  staticPreview?: boolean;
}

export function ToastItem({
  item,
  onDismiss,
  staticPreview = false,
}: ToastItemProps) {
  const [paused, setPaused] = React.useState(false);
  const variant = item.variant ?? "default";
  const isLoading = variant === "loading";
  const { border, iconClass, Icon } = variantStyles[variant];
  const duration = item.duration ?? 4500;

  React.useEffect(() => {
    if (staticPreview || isLoading || paused || duration <= 0 || !onDismiss) {
      return;
    }

    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, duration);

    return () => window.clearTimeout(timer);
  }, [duration, isLoading, item.id, onDismiss, paused, staticPreview]);

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
      aria-busy={isLoading || undefined}
      aria-disabled={item.disabled || undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3 rounded-[var(--radius-card)] border bg-surface px-4 py-3.5 shadow-[var(--shadow-elevated)]",
        "transition-colors duration-150 ease-out",
        border,
        !item.disabled && "hover:border-ink/25",
        item.disabled && "opacity-60"
      )}
    >
      <Icon
        className={cn("mt-0.5 h-4 w-4 shrink-0", iconClass)}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-snug text-ink">{item.title}</p>
        {item.description ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {item.description}
          </p>
        ) : null}

        {item.actionLabel && item.onAction ? (
          <button
            type="button"
            disabled={item.disabled || isLoading}
            onClick={item.onAction}
            className={cn(
              "mt-2 inline-flex text-xs font-medium text-accent underline underline-offset-2",
              "hover:text-accent-hover",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              "disabled:pointer-events-none disabled:opacity-50"
            )}
          >
            {item.actionLabel}
          </button>
        ) : null}
      </div>

      {onDismiss ? (
        <button
          type="button"
          disabled={item.disabled}
          onClick={() => onDismiss(item.id)}
          aria-label="Dismiss notification"
          className={cn(
            "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted",
            "transition-colors duration-150 ease-out",
            "hover:bg-[#F0EFEA] hover:text-ink",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            "disabled:pointer-events-none disabled:opacity-40"
          )}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastData[]>([]);
  const prefersReducedMotion = useReducedMotion();

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback((options: Omit<ToastData, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...options, id }]);
    return id;
  }, []);

  const update = React.useCallback(
    (id: string, patch: Partial<Omit<ToastData, "id">>) => {
      setToasts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const value = React.useMemo(
    () => ({ toast, dismiss, update }),
    [toast, dismiss, update]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
              }
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: "easeOut" }}
            >
              <ToastItem item={item} onDismiss={dismiss} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
