"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button, Input, Select, buttonVariants } from "@/components/ui";
import {
  formatStorageGb,
  type CatalogFilterOptions,
  type CatalogLaptop,
} from "@/lib/catalog/helpers";
import {
  AVAILABILITY_LABELS,
  DEFAULT_CATALOG_PARAMS,
  SCREEN_GROUP_LABELS,
  SORT_LABELS,
  SORT_VALUES,
  buildCatalogHref,
  countActiveFilters,
  type AvailabilityFilter,
  type CatalogParams,
  type CatalogSort,
  type ScreenGroup,
} from "@/lib/catalog/params";
import { cn } from "@/lib/cn";
import { getWhatsAppUrl } from "@/lib/site-config";
import { CatalogFilters, type MultiFilterKey } from "./CatalogFilters";
import { LaptopCard } from "./LaptopCard";

export interface CatalogViewProps {
  params: CatalogParams;
  laptops: CatalogLaptop[];
  totalCount: number;
  totalPages: number;
  page: number;
  options: CatalogFilterOptions;
  configured: boolean;
  error: string | null;
  siteUrl?: string;
}

interface ActiveChip {
  id: string;
  label: string;
  onRemove: () => void;
}

function buildPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function CatalogView({
  params,
  laptops,
  totalCount,
  totalPages,
  page,
  options,
  configured,
  error,
  siteUrl,
}: CatalogViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();

  // Keep search input in sync with URL (e.g. browser back/forward or Clear all)
  const [prevUrlQuery, setPrevUrlQuery] = React.useState(params.q);
  const [searchInput, setSearchInput] = React.useState(params.q);
  if (params.q !== prevUrlQuery) {
    setPrevUrlQuery(params.q);
    setSearchInput(params.q);
  }

  const debounceRef = React.useRef<number | null>(null);

  const navigate = React.useCallback(
    (next: CatalogParams) => {
      const href = buildCatalogHref(next);
      startTransition(() => {
        router.push(href, { scroll: true });
      });
    },
    [router]
  );

  // Clean up debounce timer on unmount
  React.useEffect(() => {
    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Lock body scroll & close mobile sheet on Escape
  React.useEffect(() => {
    if (!sheetOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [sheetOpen]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      navigate({ ...params, q: value.trim(), page: 1 });
    }, 300);
  };

  const handleToggleFilter = (key: MultiFilterKey, value: string | number) => {
    const next: CatalogParams = { ...params, page: 1 };

    if (key === "ram" || key === "storage") {
      const numeric = Number(value);
      const current = params[key];
      next[key] = current.includes(numeric)
        ? current.filter((item) => item !== numeric)
        : [...current, numeric];
    } else if (key === "screen") {
      const screenVal = value as ScreenGroup;
      next.screen = params.screen.includes(screenVal)
        ? params.screen.filter((item) => item !== screenVal)
        : [...params.screen, screenVal];
    } else if (key === "availability") {
      const avVal = value as AvailabilityFilter;
      next.availability = params.availability.includes(avVal)
        ? params.availability.filter((item) => item !== avVal)
        : [...params.availability, avVal];
    } else {
      const strVal = String(value);
      const current = params[key];
      next[key] = current.includes(strVal)
        ? current.filter((item) => item !== strVal)
        : [...current, strVal];
    }

    navigate(next);
  };

  const handleSortChange = (nextSort: string) => {
    if ((SORT_VALUES as readonly string[]).includes(nextSort)) {
      navigate({ ...params, sort: nextSort as CatalogSort, page: 1 });
    }
  };

  const handleClearAll = () => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    setSearchInput("");
    navigate({ ...DEFAULT_CATALOG_PARAMS, sort: params.sort });
  };

  const activeFilterCount = countActiveFilters(params);
  const hasSearchOrFilters = activeFilterCount > 0 || Boolean(params.q);

  const chips: ActiveChip[] = [];
  if (params.q) {
    chips.push({
      id: `q-${params.q}`,
      label: `Search: "${params.q}"`,
      onRemove: () => {
        setSearchInput("");
        navigate({ ...params, q: "", page: 1 });
      },
    });
  }
  for (const val of params.availability) {
    chips.push({
      id: `availability-${val}`,
      label: AVAILABILITY_LABELS[val],
      onRemove: () => handleToggleFilter("availability", val),
    });
  }
  for (const val of params.brand) {
    chips.push({
      id: `brand-${val}`,
      label: val,
      onRemove: () => handleToggleFilter("brand", val),
    });
  }
  for (const val of params.ram) {
    chips.push({
      id: `ram-${val}`,
      label: `${val} GB RAM`,
      onRemove: () => handleToggleFilter("ram", val),
    });
  }
  for (const val of params.storage) {
    chips.push({
      id: `storage-${val}`,
      label: formatStorageGb(val),
      onRemove: () => handleToggleFilter("storage", val),
    });
  }
  for (const val of params.storageType) {
    chips.push({
      id: `storageType-${val}`,
      label: val,
      onRemove: () => handleToggleFilter("storageType", val),
    });
  }
  for (const val of params.screen) {
    chips.push({
      id: `screen-${val}`,
      label: `${SCREEN_GROUP_LABELS[val]} screen`,
      onRemove: () => handleToggleFilter("screen", val),
    });
  }
  for (const val of params.processor) {
    chips.push({
      id: `processor-${val}`,
      label: val,
      onRemove: () => handleToggleFilter("processor", val),
    });
  }
  for (const val of params.graphics) {
    chips.push({
      id: `graphics-${val}`,
      label: val,
      onRemove: () => handleToggleFilter("graphics", val),
    });
  }

  const countLabel = `${totalCount} ${totalCount === 1 ? "laptop" : "laptops"}`;
  const whatsAppUrl = getWhatsAppUrl(
    params.q
      ? `Hi, I am looking for a laptop matching "${params.q}" at your store.`
      : "Hi, I would like to check which laptops are currently available in store."
  );

  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="bg-bg pb-24">
      {/* Page header + search */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Laptops
              </h1>
              <p className="mt-2 text-sm text-muted sm:text-base">
                Browse in-store models by specifications and availability.
              </p>
            </div>

            <div className="w-full md:max-w-sm">
              <Input
                type="search"
                aria-label="Search laptops by brand, model, or processor"
                placeholder="Search brand, model, or processor"
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                loading={isPending}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Mobile sticky Filters & Sort bar */}
      <div className="sticky top-16 z-30 border-b border-line bg-surface lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5 px-4 py-2.5">
          <Button
            variant="outline"
            size="sm"
            className="h-10 flex-1"
            leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            aria-controls="mobile-filters-sheet"
          >
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-medium text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>

          <div className="flex-1">
            <Select
              aria-label="Sort laptops"
              value={params.sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="h-10 text-sm"
              options={SORT_VALUES.map((val) => ({
                value: val,
                label: SORT_LABELS[val],
              }))}
            />
          </div>
        </div>
      </div>

      {/* Main layout: sidebar + grid */}
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:flex-row lg:gap-8 lg:px-8">
        {/* Desktop sidebar */}
        <aside
          aria-label="Filters"
          className="hidden w-64 shrink-0 lg:block lg:w-72"
        >
          <div className="sticky top-24 rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">
                Filters
              </h2>
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-accent hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Clear all
                </button>
              ) : null}
            </div>

            <CatalogFilters
              params={params}
              options={options}
              onToggle={handleToggleFilter}
              unavailable={Boolean(error)}
            />
          </div>
        </aside>

        {/* Results column */}
        <div className="min-w-0 flex-1">
          {/* Desktop toolbar: count + sort */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {error
                ? "Unable to load results"
                : !configured
                  ? "Supabase not connected"
                  : `Showing ${countLabel}`}
            </p>

            <div className="hidden w-48 lg:block">
              <Select
                aria-label="Sort laptops"
                value={params.sort}
                onChange={(e) => handleSortChange(e.target.value)}
                className="h-10"
                options={SORT_VALUES.map((val) => ({
                  value: val,
                  label: SORT_LABELS[val],
                }))}
              />
            </div>
          </div>

          {/* Active filter chips */}
          {chips.length > 0 ? (
            <div
              className="mb-6 flex flex-wrap items-center gap-2"
              aria-label="Active filters"
            >
              {chips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink/35 hover:bg-[#F3F2EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span>{chip.label}</span>
                  <X className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearAll}
                className="ml-1 rounded-[var(--radius-control)] px-2 py-1 text-xs font-medium text-accent hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Clear all
              </button>
            </div>
          ) : null}

          {/* Error state */}
          {error ? (
            <div
              role="alert"
              className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-surface p-6 sm:p-8"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {error}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    Check your connection and retry, or message us on WhatsApp
                    to ask what is currently in store.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Button
                      variant="primary"
                      size="md"
                      leftIcon={<RefreshCw className="h-4 w-4" />}
                      loading={isPending}
                      onClick={() =>
                        startTransition(() => {
                          router.refresh();
                        })
                      }
                    >
                      Retry
                    </Button>
                    <a
                      href={whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                      })}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>WhatsApp us</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ) : laptops.length === 0 ? (
            /* Empty state */
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-10">
              <h2 className="font-display text-lg font-semibold text-ink">
                {!configured
                  ? "Connect Supabase to load the catalog."
                  : hasSearchOrFilters
                    ? "No laptops match those filters."
                    : "No laptops are published yet."}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                {hasSearchOrFilters
                  ? "Try removing a filter or searching with fewer words. You can also ask us directly on WhatsApp."
                  : "Message us on WhatsApp to check models currently available on the display shelf."}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {hasSearchOrFilters ? (
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleClearAll}
                  >
                    Clear filters
                  </Button>
                ) : null}
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "primary", size: "md" })}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>WhatsApp us</span>
                </a>
              </div>
            </div>
          ) : (
            /* Product grid */
            <div
              className={cn(
                "grid grid-cols-1 gap-3 transition-opacity duration-150 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-3 lg:gap-5",
                isPending && "opacity-60"
              )}
              aria-busy={isPending || undefined}
            >
              {laptops.map((laptop) => (
                <LaptopCard
                  key={laptop.id}
                  laptop={laptop}
                  siteUrl={siteUrl}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!error && totalPages > 1 ? (
            <nav
              aria-label="Catalog pagination"
              className="mt-10 flex flex-wrap items-center justify-center gap-1.5 border-t border-line pt-6"
            >
              <Link
                href={buildCatalogHref({
                  ...params,
                  page: Math.max(1, page - 1),
                })}
                aria-disabled={page <= 1}
                tabIndex={page <= 1 ? -1 : undefined}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-10 gap-1 px-3",
                  page <= 1 && "pointer-events-none opacity-45"
                )}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </Link>

              {pageNumbers.map((entry, idx) =>
                entry === "ellipsis" ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 text-sm text-muted"
                    aria-hidden="true"
                  >
                    …
                  </span>
                ) : (
                  <Link
                    key={entry}
                    href={buildCatalogHref({ ...params, page: entry })}
                    aria-current={entry === page ? "page" : undefined}
                    className={buttonVariants({
                      variant: entry === page ? "primary" : "outline",
                      size: "sm",
                      className: "h-10 min-w-[40px] px-2.5",
                    })}
                  >
                    {entry}
                  </Link>
                )
              )}

              <Link
                href={buildCatalogHref({
                  ...params,
                  page: Math.min(totalPages, page + 1),
                })}
                aria-disabled={page >= totalPages}
                tabIndex={page >= totalPages ? -1 : undefined}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-10 gap-1 px-3",
                  page >= totalPages && "pointer-events-none opacity-45"
                )}
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </nav>
          ) : null}
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      <AnimatePresence>
        {sheetOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-end lg:hidden"
            role="presentation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              className="fixed inset-0 bg-[#141414]/45"
              aria-hidden="true"
              onClick={() => setSheetOpen(false)}
            />

            <motion.div
              id="mobile-filters-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Filter laptops"
              initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.22,
                ease: "easeOut",
              }}
              className="relative z-10 flex max-h-[85svh] w-full flex-col rounded-t-[16px] border-t border-line bg-surface shadow-[var(--shadow-elevated)]"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
                <h2 className="font-display text-base font-semibold text-ink">
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close filters"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-muted transition-colors hover:bg-[#F0EFEA] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                <CatalogFilters
                  params={params}
                  options={options}
                  onToggle={handleToggleFilter}
                  unavailable={Boolean(error)}
                />
              </div>

              <div className="flex items-center gap-3 border-t border-line bg-surface px-4 py-3.5">
                {activeFilterCount > 0 ? (
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleClearAll}
                  >
                    Clear all
                  </Button>
                ) : null}
                <Button
                  variant="primary"
                  size="md"
                  className="min-w-0 flex-1"
                  onClick={() => setSheetOpen(false)}
                >
                  Show {countLabel}
                </Button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

    </div>
  );
}
