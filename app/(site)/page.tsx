import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  MapPin,
  Phone,
} from "lucide-react";
import { buttonVariants } from "@/components/ui";
import {
  BannerSlider,
  FeaturedBrandsShowcase,
  HomeProductGrid,
  HeroSection,
  HowItWorksShowcase,
  Reveal,
} from "@/components/site";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { getActiveBanners } from "@/lib/data/banners";
import { getBranches } from "@/lib/data/branches";
import { getHomeCatalogLaptops } from "@/lib/data/laptops";
import { getStoreProducts } from "@/lib/data/store-products";
import { getWhatsAppUrl, siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title:
    "NCworld (Nice Computer World) Gajraula — Laptops, Desktops & LED TVs",
  description:
    "Visit NCworld (NC World / Nice Computer World) at Gajraula Chopla, District Moradabad, UP. Browse laptops, desktop computers, LED TVs and monitors, hold in store for 24 hours, and test before you buy.",
  alternates: {
    canonical: "/",
  },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [banners, { laptops, brands }, { products: computers }, { products: ledProducts }, { branches }] = await Promise.all([
    getActiveBanners(),
    getHomeCatalogLaptops(),
    getStoreProducts(["desktop_pc"]),
    getStoreProducts(["led_tv", "monitor"]),
    getBranches(),
  ]);

  const primaryBranch = branches[0] ?? null;
  const branchPhone = primaryBranch?.phone?.trim() || siteConfig.phone;
  const branchPhoneHref = primaryBranch?.phone?.trim()
    ? `tel:${primaryBranch.phone.replace(/\s+/g, "")}`
    : siteConfig.phoneLink;
  const branchMapUrl = primaryBranch?.map_url?.trim() || siteConfig.mapUrl;
  const whatsAppUrl = getWhatsAppUrl();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || undefined;
  const availableBrands = Object.fromEntries(
    brands.map((brand) => [brand.toLocaleLowerCase(), brand])
  );
  const homeProducts = [
    ...laptops.map((product) => ({ kind: "laptop" as const, product })),
    ...computers.map((product) => ({ kind: "store" as const, product })),
    ...ledProducts.map((product) => ({ kind: "store" as const, product })),
  ].sort(
    (a, b) =>
      new Date(b.product.createdAt).getTime() -
      new Date(a.product.createdAt).getTime()
  );

  return (
    <div className="bg-white">
      {/* Clean vector desk showcase; animations honor reduced-motion preferences. */}
      <HeroSection whatsAppUrl={whatsAppUrl} />

      {/* All published product categories are mixed into one newest-first feed. */}
      <section className="border-b border-[#EEF0F6] bg-white">
        <Reveal className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Explore our products
            </h2>
            <p className="mt-1 text-sm text-muted">
              Laptops, desktop computers, LED TVs and monitors — all in one place.
            </p>
          </div>
          {homeProducts.length > 0 ? (
            <HomeProductGrid items={homeProducts} siteUrl={siteUrl} />
          ) : (
            <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-[#FAFAFA] px-5 py-8 text-center text-sm text-muted">
              Products will appear here as soon as they are published.
            </p>
          )}
        </Reveal>
      </section>

      <section className="border-b border-[#EEF0F6] bg-[#F7F8FE]">
        <Reveal className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                Your favourite brands
              </h2>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                Pick a brand to explore verified in-store models.
              </p>
            </div>
            <Link
              href="/laptops"
              className="shrink-0 rounded-full border border-[#DCDCE2] bg-white px-4 py-1.5 text-xs font-bold text-ink transition-colors hover:border-ink sm:text-sm"
            >
              View all
            </Link>
          </div>
          <FeaturedBrandsShowcase availableBrands={availableBrands} />
        </Reveal>
      </section>

      {/* Admin-managed banners follow the mixed product feed. */}
      {banners.length > 0 ? <BannerSlider banners={banners} /> : null}

      {/* How it works */}
      <section className="border-b border-[#EEF0F6] bg-white">
        <Reveal className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              How it works
            </h2>
            <p className="mt-2 text-sm text-muted sm:text-base">
              No online checkout or courier delivery. Every laptop is handed
              over after you test it at our counter.
            </p>
          </div>

          <HowItWorksShowcase />
        </Reveal>
      </section>

      {/* Visit us */}
      <section className="bg-[#F9FAFF]">
        <Reveal className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-8 rounded-[26px] border border-[#EAECF4] bg-white p-6 shadow-[0_14px_34px_-20px_rgba(41,72,255,0.16)] sm:p-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                Visit us
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {primaryBranch?.name || siteConfig.shopName}
              </h2>

              <address className="mt-4 flex flex-col gap-1 text-sm not-italic leading-relaxed text-muted sm:text-base">
                {primaryBranch ? (
                  <span>{primaryBranch.address}</span>
                ) : (
                  <>
                    <span>{siteConfig.address.line1}</span>
                    <span>{siteConfig.address.line2}</span>
                    <span>{siteConfig.address.cityStatePin}</span>
                  </>
                )}
              </address>

              {primaryBranch?.timings ? (
                <p className="mt-4 flex items-center gap-2 text-sm text-muted">
                  <Clock className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                  <span>{primaryBranch.timings}</span>
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-2">
                  {siteConfig.timings.map((entry) => (
                    <li
                      key={entry.days}
                      className="flex items-center gap-2 text-sm text-muted"
                    >
                      <Clock className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                      <span>
                        <span className="font-medium text-ink">
                          {entry.days}:
                        </span>{" "}
                        {entry.hours}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-col gap-2.5 lg:col-span-5">
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  fullWidth: true,
                  className:
                    "border-[#0A0A0D] !bg-white bg-none !text-[#0A0A0D] hover:!bg-[#F5F5F7]",
                })}
              >
                <WhatsAppIcon className="h-5 w-5 shrink-0" />
                <span>WhatsApp us</span>
              </a>

              <a
                href={branchPhoneHref}
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  fullWidth: true,
                })}
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Call {branchPhone}</span>
              </a>

              <a
                href={branchMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  fullWidth: true,
                })}
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Open in Google Maps</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
