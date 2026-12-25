"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60svh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-soft)]">
        <div className="flex items-start gap-2.5 text-[#991B1B]">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h1 className="font-display text-lg font-semibold text-ink">
              Something went wrong
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {error.message || "Unable to load this admin screen right now."}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button variant="primary" size="sm" onClick={reset}>
            Try again
          </Button>
          <Link
            href="/admin/login"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
