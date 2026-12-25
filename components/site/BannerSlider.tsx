"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { BannerItem } from "@/lib/data/banners";
import { cn } from "@/lib/cn";

export interface BannerSliderProps {
  banners: BannerItem[];
}

const AUTOPLAY_MS = 5500;

export function BannerSlider({ banners }: BannerSliderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const touchStartX = React.useRef<number | null>(null);

  const count = banners.length;
  const safeIndex = count > 0 ? Math.min(index, count - 1) : 0;

  const goPrev = React.useCallback(() => {
    setIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = React.useCallback(() => {
    setIndex((prev) => (prev + 1) % count);
  }, [count]);

  React.useEffect(() => {
    if (count <= 1 || paused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, prefersReducedMotion]);

  if (count === 0) return null;

  const current = banners[safeIndex];
  const isExternal = current.link?.startsWith("https://") ?? false;

  const handleTouchStart = (e: React.TouchEvent) => {
    setPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null && count > 1) {
      const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
      const delta = endX - touchStartX.current;
      touchStartX.current = null;
      if (Math.abs(delta) >= 40) {
        if (delta > 0) goPrev();
        else goNext();
      }
    }
    setPaused(false);
  };

  const slideContent = (
    <div className="absolute inset-0">
      <Image
        src={current.imageUrl}
        alt={current.title}
        fill
        priority={safeIndex === 0}
        sizes="(max-width: 1200px) 100vw, 1280px"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 px-5 pt-20 pb-5 sm:top-0 sm:bottom-auto sm:flex sm:h-full sm:max-w-2xl sm:flex-col sm:items-start sm:justify-center sm:px-10 sm:py-10 lg:px-14">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/20 px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-white backdrop-blur-sm sm:text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
          NCWORLD · IN STORE NOW
        </span>
        <p className="mt-3 max-w-xl font-display text-xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:mt-5 sm:text-3xl lg:text-4xl">
          {current.title}
        </p>
        <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-white/85 sm:block lg:text-base">
          Explore the latest laptops, then try your favourite in person.
        </p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-[var(--radius-control)] bg-white px-4 py-2.5 text-xs font-semibold text-ink shadow-[var(--shadow-soft)] sm:mt-6 sm:text-sm">
          Explore laptops
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
    </div>
  );

  return (
    <section
      aria-label="Store highlights"
      className="mx-auto max-w-7xl px-4 pt-4 pb-2 sm:px-6 sm:pt-6 lg:px-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative">
        <div className="relative aspect-[16/8] w-full overflow-hidden rounded-[20px] border border-line bg-[#171717] shadow-[var(--shadow-elevated)] sm:aspect-[16/6] lg:aspect-[16/5.4]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.id}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.025 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {current.link ? (
                isExternal ? (
                  <a
                    href={current.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Explore: ${current.title}`}
                    className="absolute inset-0 rounded-[20px] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white"
                  >
                    {slideContent}
                  </a>
                ) : (
                  <Link
                    href={current.link}
                    aria-label={`Explore: ${current.title}`}
                    className="absolute inset-0 rounded-[20px] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white"
                  >
                    {slideContent}
                  </Link>
                )
              ) : (
                slideContent
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner"
              className="absolute top-1/2 left-3 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-[var(--shadow-soft)] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:inline-flex"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner"
              className="absolute top-1/2 right-3 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-[var(--shadow-soft)] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:inline-flex"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="mt-3 flex items-center justify-center gap-2">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Show banner ${i + 1}: ${b.title}`}
                  aria-current={i === safeIndex ? "true" : undefined}
                  className={cn(
                    "h-2 rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    i === safeIndex
                      ? "w-6 bg-accent"
                      : "w-2 bg-line hover:bg-muted/60"
                  )}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
