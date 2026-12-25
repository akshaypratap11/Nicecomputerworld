"use client";

import * as React from "react";
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { loginAction, type LoginActionState } from "@/app/admin/actions";

const initialState: LoginActionState = {
  error: null,
};

export interface LoginFormProps {
  nextPath: string;
  disabled?: boolean;
}

export function LoginForm({ nextPath, disabled = false }: LoginFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    loginAction,
    initialState
  );
  const [showPassword, setShowPassword] = React.useState(false);

  const isDisabled = disabled || isPending;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="next" value={nextPath} />

      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#F3C6C6] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <Input
        name="email"
        type="email"
        label="Email address"
        placeholder="owner@example.com"
        autoComplete="email"
        inputMode="email"
        required
        disabled={isDisabled}
        error={state.fieldErrors?.email}
        leftIcon={<Mail className="h-4 w-4" />}
      />

      <div className="flex flex-col gap-1.5">
        <div className="relative">
          <Input
            name="password"
            type={showPassword ? "text" : "password"}
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            disabled={isDisabled}
            error={state.fieldErrors?.password}
            leftIcon={<Lock className="h-4 w-4" />}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isDisabled}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-[30px] right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted transition-colors hover:bg-[#F0EFEA] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={disabled}
        loading={isPending}
        loadingText="Signing in…"
      >
        Sign in
      </Button>
    </form>
  );
}
