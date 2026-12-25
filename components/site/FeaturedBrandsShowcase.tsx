"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

interface BrandCardItem {
  name: string;
  subtitle: string;
  glow: string;
  accentText: string;
}

const BRAND_ITEMS: readonly BrandCardItem[] = [
  {
    name: "Dell",
    subtitle: "Inspiron · XPS · Latitude",
    glow: "from-sky-500/15 via-blue-500/10 to-transparent",
    accentText: "group-hover:text-[#007DB8]",
  },
  {
    name: "Acer",
    subtitle: "Aspire · Swift · Nitro",
    glow: "from-emerald-500/15 via-lime-500/10 to-transparent",
    accentText: "group-hover:text-[#15803D]",
  },
  {
    name: "ASUS",
    subtitle: "Vivobook · Zenbook · ROG",
    glow: "from-indigo-500/15 via-violet-500/10 to-transparent",
    accentText: "group-hover:text-[#4338CA]",
  },
  {
    name: "HP",
    subtitle: "Pavilion · Envy · Victus",
    glow: "from-cyan-500/15 via-sky-500/10 to-transparent",
    accentText: "group-hover:text-[#0284C7]",
  },
  {
    name: "Lenovo",
    subtitle: "IdeaPad · ThinkPad · LOQ",
    glow: "from-rose-500/15 via-red-500/10 to-transparent",
    accentText: "group-hover:text-[#DC2626]",
  },
];

export function FeaturedBrandsShowcase({
  availableBrands,
}: {
  availableBrands: Record<string, string>;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="-mx-4 flex gap-3.5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
      {BRAND_ITEMS.map((brand, idx) => {
        const exactBrand =
          availableBrands[brand.name.toLocaleLowerCase()] ?? brand.name;

        const inner = (
          <Link
            href={`/laptops?brand=${encodeURIComponent(exactBrand)}`}
            aria-label={`View ${brand.name} laptops`}
            className="group relative flex h-32 min-w-[160px] shrink-0 flex-col justify-between overflow-hidden rounded-[24px] border border-[#EAECF4] bg-white p-4 shadow-[0_10px_26px_-16px_rgba(41,72,255,0.14)] transition-[border-color,box-shadow] duration-300 hover:border-[#2948FF]/45 hover:shadow-[0_20px_36px_-16px_rgba(41,72,255,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2948FF] sm:h-36 sm:min-w-0"
          >
            {/* Brand signature ambient aura */}
            <div
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${brand.glow} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
              aria-hidden="true"
            />

            <div className="relative flex items-center justify-between">
              <span className="rounded-full bg-[#F4F4F6] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted transition-colors group-hover:bg-white">
                Brand
              </span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F4F4F6] text-ink opacity-60 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-ink group-hover:text-white group-hover:opacity-100">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>

            <div className="relative flex flex-col gap-1.5">
              <span
                className={`font-display text-[30px] font-black leading-none tracking-[-0.05em] text-[#111827] transition-colors duration-200 sm:text-[32px] ${brand.accentText} ${
                  brand.name === "Acer" || brand.name === "ASUS" ? "italic" : ""
                } ${brand.name === "Vivo" ? "lowercase tracking-[-0.07em]" : ""}`}
              >
                {brand.name === "HP" ? (
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border-[4px] border-current text-[19px] font-black italic tracking-[-0.08em]">
                    hp
                  </span>
                ) : (
                  brand.name
                )}
              </span>
              <span className="truncate text-[11px] font-medium text-muted">
                {brand.subtitle}
              </span>
            </div>
          </Link>
        );

        if (prefersReducedMotion) {
          return <div key={brand.name}>{inner}</div>;
        }

        return (
          <motion.div
            key={brand.name}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.98 }}
            transition={{
              duration: 0.38,
              delay: idx * 0.05,
              ease: [0.22, 1, 0.36, 1],
              y: { type: "spring", stiffness: 360, damping: 24 },
            }}
          >
            {inner}
          </motion.div>
        );
      })}
    </div>
  );
}
