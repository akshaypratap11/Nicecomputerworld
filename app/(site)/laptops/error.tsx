"use client";

import { AlertCircle, MessageCircle, RefreshCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui";
import { getWhatsAppUrl } from "@/lib/site-config";

export default function LaptopsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div
        role="alert"
        className="max-w-lg rounded-[var(--radius-card)] border border-[#F3C6C6] bg-surface p-6 shadow-[var(--shadow-soft)]"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]"
            aria-hidden="true"
          />
          <div>
            <h1 className="font-display text-xl font-semibold text-ink">
              Unable to load laptops
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Something went wrong while fetching the catalog. Try again or ask
              us directly on WhatsApp.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="md"
                leftIcon={<RefreshCw className="h-4 w-4" />}
                onClick={reset}
              >
                Retry
              </Button>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp us</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
