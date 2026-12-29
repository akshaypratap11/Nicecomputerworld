"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ProductPhoto } from "@/lib/data/product";
import { cn } from "@/lib/cn";

export interface ProductGalleryProps {
  photos: ProductPhoto[];
  altBase: string;
}

const emptySubscribe = () => () => {};

export function ProductGallery({ photos, altBase }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [zoomed, setZoomed] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();
  const touchStartX = React.useRef<number | null>(null);
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const count = photos.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;
  const current = count > 0 ? photos[safeIndex] : null;

  const goToIndex = React.useCallback(
    (nextIndex: number) => {
      if (count <= 1) return;
      setDirection(nextIndex >= safeIndex ? 1 : -1);
      setZoomed(false);
      setActiveIndex(nextIndex);
    },
    [count, safeIndex]
  );

  const goPrev = React.useCallback(() => {
    if (count <= 1) return;
    setDirection(-1);
    setZoomed(false);
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = React.useCallback(() => {
    if (count <= 1) return;
    setDirection(1);
    setZoomed(false);
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  // Keyboard navigation in fullscreen lightbox
  React.useEffect(() => {
    if (!fullscreen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFullscreen(false);
        setZoomed(false);
      } else if (event.key === "ArrowLeft") {
        goPrev();
      } else if (event.key === "ArrowRight") {
        goNext();
      } else if (event.key === "+" || event.key === "=") {
        setZoomed(true);
      } else if (event.key === "-") {
        setZoomed(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [fullscreen, goNext, goPrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goPrev();
    else goNext();
  };

  const handleInlineKeyDown = (e: React.KeyboardEvent) => {
    if (count <= 1) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  if (!current) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2.5 rounded-[var(--radius-card)] border border-line bg-white text-muted">
        <ImageIcon className="h-10 w-10 stroke-[1.4]" aria-hidden="true" />
        <p className="text-sm font-medium">No photos uploaded yet</p>
        <p className="text-xs text-muted">Ask on WhatsApp for live store photos</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Main 4:3 frame */}
      <div
        tabIndex={0}
        onKeyDown={handleInlineKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        aria-label={`${altBase} image gallery, photo ${safeIndex + 1} of ${count}`}
        className="group relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-card)] border border-line bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? 32 : -32 }
            }
            animate={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? -32 : 32 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.22,
              ease: "easeOut",
            }}
            className="absolute inset-0"
          >
            <Image
              src={current.url}
              alt={`${altBase} — photo ${safeIndex + 1}`}
              fill
              priority={safeIndex === 0}
              sizes="(max-width: 1023px) 100vw, 55vw"
              className="object-contain p-5 sm:p-8"
            />
          </motion.div>
        </AnimatePresence>

        {/* Fullscreen trigger */}
        <button
          type="button"
          onClick={() => {
            setZoomed(false);
            setFullscreen(true);
          }}
          aria-label="Open full screen image"
          className="absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-line bg-surface/95 text-ink shadow-[var(--shadow-soft)] transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Prev / Next arrows */}
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[var(--radius-control)] border border-line bg-surface/95 text-ink shadow-[var(--shadow-soft)] transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[var(--radius-control)] border border-line bg-surface/95 text-ink shadow-[var(--shadow-soft)] transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 left-3 rounded-[var(--radius-control)] border border-line bg-surface/95 px-2.5 py-1 text-xs font-medium text-ink">
              {safeIndex + 1} / {count}
            </span>
          </>
        ) : null}
      </div>

      {/* Slide dots + Thumbnails */}
      {count > 1 ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-center gap-1.5">
            {photos.map((photo, index) => {
              const active = index === safeIndex;
              return (
                <button
                  key={`dot-${photo.id}`}
                  type="button"
                  onClick={() => goToIndex(index)}
                  aria-label={`Slide to photo ${index + 1}`}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "h-2 rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                    active ? "w-5 bg-ink" : "w-2 bg-line hover:bg-muted/60"
                  )}
                />
              );
            })}
          </div>

          <div
            className="flex gap-2.5 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Product thumbnails"
          >
            {photos.map((photo, index) => {
              const active = index === safeIndex;
              return (
                <button
                  key={photo.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`View photo ${index + 1}`}
                  onMouseEnter={() => goToIndex(index)}
                  onClick={() => goToIndex(index)}
                  className={cn(
                    "relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-[var(--radius-control)] border bg-white transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    active
                      ? "border-ink ring-2 ring-ink/15"
                      : "border-line hover:border-ink/40"
                  )}
                >
                  <Image
                    src={photo.url}
                    alt=""
                    fill
                    sizes="80px"
                    className="object-contain p-1"
                  />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Fullscreen lightbox with zoom & keyboard support */}
      {mounted && fullscreen
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${altBase} full screen photo`}
              className="fixed inset-0 z-[70] flex flex-col bg-[#141414]/95 text-white"
            >
              <div className="flex items-center justify-between border-b border-white/15 px-4 py-3 sm:px-6">
                <span className="text-sm font-medium">
                  {altBase} ({safeIndex + 1} / {count})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomed((prev) => !prev)}
                    aria-label={zoomed ? "Zoom out" : "Zoom in"}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-white/20 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {zoomed ? (
                      <ZoomOut className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ZoomIn className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFullscreen(false);
                      setZoomed(false);
                    }}
                    aria-label="Close full screen view"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-white/20 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                className="relative flex flex-1 items-center justify-center overflow-auto p-4"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <div
                  onClick={() => setZoomed((prev) => !prev)}
                  className={cn(
                    "relative h-full w-full max-w-5xl cursor-zoom-in transition-transform duration-200 ease-out",
                    zoomed && "cursor-zoom-out scale-[1.8]"
                  )}
                >
                  <Image
                    src={current.url}
                    alt={`${altBase} — photo ${safeIndex + 1}`}
                    fill
                    sizes="100vw"
                    className="object-contain"
                  />
                </div>

                {count > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous photo"
                      className="fixed top-1/2 left-4 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-control)] border border-white/20 bg-[#141414]/80 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next photo"
                      className="fixed top-1/2 right-4 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-control)] border border-white/20 bg-[#141414]/80 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
