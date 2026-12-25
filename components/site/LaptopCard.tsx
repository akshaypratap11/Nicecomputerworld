"use client";

import Image from "next/image";
import Link from "next/link";
import { Image as ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui";
import { buildKeySpecsLine, type CatalogLaptop } from "@/lib/catalog/helpers";
import { AVAILABILITY_LABELS } from "@/lib/catalog/params";
import { getWhatsAppUrl } from "@/lib/site-config";
import { AnimatedProductCard } from "./AnimatedProductCard";
import { WhatsAppIcon } from "./WhatsAppIcon";

export interface LaptopCardProps {
  laptop: CatalogLaptop;
  siteUrl?: string;
}

const AVAILABILITY_BADGE_VARIANT = {
  in_stock: "accent",
  out_of_stock: "danger",
  coming_soon: "warning",
} as const;

export function LaptopCard({ laptop, siteUrl }: LaptopCardProps) {
  const detailsPath = `/laptops/${encodeURIComponent(laptop.slug)}`;
  const baseUrl = siteUrl?.replace(/\/+$/, "") ?? "";
  const pageLink = baseUrl ? `${baseUrl}${detailsPath}` : detailsPath;
  const laptopName = `${laptop.brand} ${laptop.model}`;
  const whatsAppUrl = getWhatsAppUrl(
    `Hi, I'm interested in the ${laptopName}. Link: ${pageLink}`
  );

  const specs = buildKeySpecsLine(laptop);

  return (
    <AnimatedProductCard>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F7FF]">
        {laptop.photoUrl ? (
          <>
            <Image
              src={laptop.photoUrl}
              alt={`${laptopName} product photo`}
              fill
              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
              className="object-contain p-4 transition-transform duration-500 group-hover/card:scale-[1.035] sm:p-5"
            />
            {laptop.secondPhotoUrl ? (
              <Image
                src={laptop.secondPhotoUrl}
                alt=""
                fill
                sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
                className="pointer-events-none object-contain p-4 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 group-focus-within/card:opacity-100 sm:p-5"
              />
            ) : null}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
            <ImageIcon className="h-8 w-8 stroke-[1.4]" aria-hidden="true" />
            <span className="text-xs font-medium">Photo coming soon</span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full border border-[#E2E6F5] bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-[#2948FF] shadow-[var(--shadow-soft)]">
          Laptop
        </span>
      </div>

      <div className="flex flex-1 flex-col bg-white px-4 py-4 sm:px-5 sm:py-5">
        <p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase sm:text-[11px]">
          {laptop.brand}
        </p>
        <h2 className="mt-1.5 line-clamp-2 min-h-[2.75rem] font-display text-[15px] font-bold leading-snug tracking-tight text-ink sm:text-base">
          {laptop.model}
        </h2>
        <p
          className="mt-2 line-clamp-1 min-h-4 text-[11px] leading-4 text-muted sm:text-xs"
          title={specs}
        >
          {specs}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F1F3F9] pt-3.5">
          <Badge
            variant={AVAILABILITY_BADGE_VARIANT[laptop.availability]}
            size="sm"
            dot
            className="max-w-[calc(100%-2.5rem)] truncate"
          >
            {AVAILABILITY_LABELS[laptop.availability]}
          </Badge>
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ask about ${laptopName} on WhatsApp`}
            title="Ask on WhatsApp"
            className="relative z-20 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-[0_6px_14px_-4px_rgba(37,211,102,0.55)] transition-transform duration-200 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
          >
            <WhatsAppIcon className="h-8 w-8" />
          </a>
        </div>
      </div>

      <Link
        href={detailsPath}
        aria-label={`View ${laptopName} details`}
        className="absolute inset-0 z-10 rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span className="sr-only">View {laptopName}</span>
      </Link>
    </AnimatedProductCard>
  );
}
