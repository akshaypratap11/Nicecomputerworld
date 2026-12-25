"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui";
import { logoutAction } from "@/app/admin/actions";

export interface LogoutButtonProps {
  variant?: "outline" | "ghost" | "secondary";
  size?: "sm" | "md";
  label?: string;
}

export function LogoutButton({
  variant = "outline",
  size = "sm",
  label = "Log out",
}: LogoutButtonProps) {
  const [isPending, startTransition] = React.useTransition();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      loading={isPending}
      loadingText="Signing out…"
      leftIcon={<LogOut className="h-4 w-4" />}
      onClick={() => {
        startTransition(() => {
          void logoutAction();
        });
      }}
    >
      {label}
    </Button>
  );
}
