import Link from "next/link";
import { buttonVariants } from "@/components/ui";

export default function HoldPolicyPlaceholderPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-lg rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-soft)]">
        <p className="text-xs font-medium tracking-wider text-muted uppercase">
          Placeholder Route
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-ink">
          Hold policy
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Policy content will be added in a later step.
        </p>
        <div className="mt-6">
          <Link
            href="/styleguide"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View Styleguide
          </Link>
        </div>
      </div>
    </section>
  );
}
