import Link from "next/link";
import { buttonVariants } from "@/components/ui";

export default function LaptopNotFound() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="max-w-md rounded-[var(--radius-card)] border border-line bg-surface p-8 shadow-[var(--shadow-soft)]">
        <p className="text-xs font-medium tracking-wider text-muted uppercase">
          404 — Not found
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-ink">
          Laptop not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          This laptop may have been unpublished or the link might be incorrect.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/laptops"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Browse laptops
          </Link>
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Go home
          </Link>
        </div>
      </div>
    </section>
  );
}
