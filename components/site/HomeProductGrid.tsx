"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { CatalogLaptop } from "@/lib/catalog/helpers";
import type { StoreProduct } from "@/lib/data/store-products";
import { LaptopCard } from "./LaptopCard";
import { StoreProductCard } from "./StoreProductCard";

export type HomeProductItem =
  | { kind: "laptop"; product: CatalogLaptop }
  | { kind: "store"; product: StoreProduct };

export function HomeProductGrid({
  items,
  siteUrl,
}: {
  items: HomeProductItem[];
  siteUrl?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const [paused, setPaused] = React.useState(false);

  const scrollByCard = React.useCallback((direction: -1 | 1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const firstCard = viewport.querySelector<HTMLElement>("[data-carousel-card]");
    const gap = 16;
    const distance = (firstCard?.getBoundingClientRect().width ?? viewport.clientWidth * 0.72) + gap;
    viewport.scrollBy({ left: distance * direction, behavior: "smooth" });
  }, []);

  React.useEffect(() => {
    if (paused || prefersReducedMotion || items.length < 2) return;
    const timer = window.setInterval(() => {
      const viewport = viewportRef.current;
      if (!viewport) return;
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      if (maxScroll <= 2) return;
      if (viewport.scrollLeft >= maxScroll - 4) {
        viewport.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scrollByCard(1);
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [items.length, paused, prefersReducedMotion, scrollByCard]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        ref={viewportRef}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:gap-4 sm:px-6 lg:-mx-8 lg:gap-5 lg:px-8 [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none" }}
        aria-label="Product carousel"
      >
        {items.map((item, index) => {
          const card = item.kind === "laptop" ? (
            <LaptopCard laptop={item.product} siteUrl={siteUrl} />
          ) : (
            <StoreProductCard product={item.product} />
          );

          return (
            <div
              key={item.product.id}
              data-carousel-card
              className="w-[62vw] max-w-[205px] shrink-0 snap-start sm:w-[30vw] sm:max-w-[215px] lg:w-[16%] lg:max-w-[205px]"
            >
              {prefersReducedMotion ? card : (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: (index % 8) * 0.035, ease: "easeOut" }}
                  className="h-full"
                >
                  {card}
                </motion.div>
              )}
            </div>
          );
        })}
      </div>

      {items.length > 1 ? (
        <div className="mt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Previous products"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFDFE1] bg-white text-ink shadow-[var(--shadow-soft)] transition-colors hover:border-ink hover:bg-[#F7F7F7]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Next products"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFDFE1] bg-white text-ink shadow-[var(--shadow-soft)] transition-colors hover:border-ink hover:bg-[#F7F7F7]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ) : null
      }
    </div>
  );
}