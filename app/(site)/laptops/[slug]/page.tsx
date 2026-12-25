import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ChevronRight,
  MapPin,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  Badge,
  buttonVariants,
} from "@/components/ui";
import {
  LaptopCard,
  ProductActions,
  ProductGallery,
  ShareButton,
} from "@/components/site";
import { formatStorageGb } from "@/lib/catalog/helpers";
import { AVAILABILITY_LABELS } from "@/lib/catalog/params";
import { buildProductJsonLd, buildSpecGroups } from "@/lib/catalog/spec-utils";
import { getLaptopBySlug } from "@/lib/data/product";
import { getWhatsAppUrl } from "@/lib/site-config";

export const dynamic = "force-dynamic";

const AVAILABILITY_BADGE_VARIANT = {
  in_stock: "accent",
  out_of_stock: "danger",
  coming_soon: "warning",
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getLaptopBySlug(slug);

  if (result.status !== "ok") {
    return {
      title: "Laptop not found",
    };
  }

  const { product } = result;
  const title = `${product.brand} ${product.model}`;
  const description =
    product.description?.trim() ||
    `${title} specifications and in-store availability. Contact us for details and hold requests.`;
  const mainPhoto = product.photos[0]?.url;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: mainPhoto ? [{ url: mainPhoto, alt: title }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getLaptopBySlug(slug);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status === "error") {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="max-w-lg rounded-[var(--radius-card)] border border-[#F3C6C6] bg-surface p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]"
              aria-hidden="true"
            />
            <div>
              <h1 className="font-display text-xl font-semibold text-ink">
                {result.message}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Please try again or contact us directly on WhatsApp.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href={`/laptops/${encodeURIComponent(slug)}`}
                  className={buttonVariants({ variant: "primary", size: "md" })}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry</span>
                </Link>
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

  const { product } = result;
  const laptopName = `${product.brand} ${product.model}`;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || undefined;
  const pageUrl = siteUrl
    ? `${siteUrl.replace(/\/+$/, "")}/laptops/${encodeURIComponent(product.slug)}`
    : undefined;
  const whatsAppUrl = getWhatsAppUrl(
    `Hi, I would like to ask about the ${laptopName}.${pageUrl ? ` Link: ${pageUrl}` : ""}`
  );

  const keySpecs = [
    product.processor ? { label: "Processor", value: product.processor } : null,
    product.generation ? { label: "Generation", value: product.generation } : null,
    product.ramGb ? { label: "RAM", value: `${product.ramGb} GB` } : null,
    product.storageGb
      ? {
          label: "Storage",
          value: product.storageType
            ? `${formatStorageGb(product.storageGb)} ${product.storageType}`
            : formatStorageGb(product.storageGb),
        }
      : null,
    product.screenInch
      ? { label: "Display", value: `${product.screenInch}"` }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  const specGroups = buildSpecGroups(product);
  const jsonLd = buildProductJsonLd({
    brand: product.brand,
    model: product.model,
    slug: product.slug,
    description: product.description,
    color: product.color,
    photoUrls: product.photos.map((p) => p.url),
    siteUrl,
  });

  return (
    <div className="bg-bg pb-24 md:pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumb: Home > Laptops > Brand > Model */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted sm:text-sm"
        >
          <Link href="/" className="transition-colors hover:text-ink">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Link href="/laptops" className="transition-colors hover:text-ink">
            Laptops
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Link
            href={`/laptops?brand=${encodeURIComponent(product.brand)}`}
            className="transition-colors hover:text-ink"
          >
            {product.brand}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate font-medium text-ink" aria-current="page">
            {product.model}
          </span>
        </nav>

        {/* Main 2-column layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Gallery */}
          <div className="lg:col-span-7">
            <ProductGallery photos={product.photos} altBase={laptopName} />
          </div>

          {/* Right: Details & Actions */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-muted uppercase">
                  {product.brand}
                </span>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={AVAILABILITY_BADGE_VARIANT[product.availability]}
                    size="sm"
                    dot
                  >
                    {AVAILABILITY_LABELS[product.availability]}
                  </Badge>
                  <ShareButton title={laptopName} url={pageUrl} />
                </div>
              </div>

              <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {product.model}
              </h1>

              <div className="mt-4 rounded-[var(--radius-control)] border border-line bg-[#FAFAFA] px-4 py-3">
                <p className="text-sm font-semibold text-ink">See it. Test it. Make your choice.</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Visit our store to inspect this laptop in person. Free 24-hour holds are available.
                </p>
              </div>
            </div>

            {/* 4 Key specs */}
            {keySpecs.length > 0 ? (
              <dl className="grid grid-cols-2 gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4">
                {keySpecs.map((spec) => (
                  <div key={spec.label}>
                    <dt className="text-xs text-muted">{spec.label}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-ink">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {/* Warranty */}
            {product.warranty ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm text-muted">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span>Warranty: {product.warranty}</span>
                </div>
              </div>
            ) : null}

            {/* Branch availability (boolean only — never exact quantity) */}
            {product.branchAvailability.length > 0 ? (
              <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
                <h2 className="text-xs font-semibold tracking-wider text-ink uppercase">
                  Availability by branch
                </h2>
                <ul className="mt-3 flex flex-col divide-y divide-line">
                  {product.branchAvailability.map((branch) => (
                    <li
                      key={branch.branchId}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-muted"
                            aria-hidden="true"
                          />
                          <span className="truncate">{branch.branchName}</span>
                        </p>
                        <p className="mt-0.5 pl-5 text-xs text-muted">
                          {branch.address}
                        </p>
                      </div>
                      <Badge
                        variant={branch.inStock ? "accent" : "danger"}
                        size="sm"
                        dot
                      >
                        {branch.inStock ? "In stock" : "Out of stock"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Action buttons & real forms modal */}
            <ProductActions
              laptopId={product.id}
              laptopName={laptopName}
              isComingSoon={product.isComingSoon}
              isOutOfStock={product.availability === "out_of_stock"}
              branches={product.branchAvailability}
              whatsAppUrl={whatsAppUrl}
            />
          </div>
        </div>

        {/* Description & grouped specifications */}
        <div className="mt-14 grid grid-cols-1 gap-10 border-t border-line pt-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
              Specifications
            </h2>

            {specGroups.length > 0 ? (
              <div className="mt-6 flex flex-col gap-6">
                {specGroups.map((group) => (
                  <div
                    key={group.title}
                    className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface"
                  >
                    <h3 className="border-b border-line bg-[#F6F5F1] px-5 py-3 text-xs font-semibold tracking-wider text-ink uppercase">
                      {group.title}
                    </h3>
                    <dl className="divide-y divide-line">
                      {group.rows.map((row) => (
                        <div
                          key={row.label}
                          className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-3 sm:gap-4"
                        >
                          <dt className="text-sm text-muted">{row.label}</dt>
                          <dd className="text-sm font-medium text-ink sm:col-span-2">
                            {row.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">
                Detailed specifications are available in store.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-10 lg:col-span-5">
            {product.description ? (
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                  Overview
                </h2>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted sm:text-base">
                  {product.description}
                </p>
              </div>
            ) : null}

            {/* Approved reviews only */}
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                Customer reviews
              </h2>

              {product.reviews.length > 0 ? (
                <ul className="mt-4 flex flex-col gap-3">
                  {product.reviews.map((review) => (
                    <li
                      key={review.id}
                      className="rounded-[var(--radius-card)] border border-line bg-surface p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink">
                          {review.name}
                        </span>
                        <span
                          className="inline-flex items-center gap-0.5 text-xs font-medium text-ink"
                          aria-label={`Rated ${review.rating} out of 5`}
                        >
                          <Star
                            className="h-3.5 w-3.5 fill-accent text-accent"
                            aria-hidden="true"
                          />
                          {review.rating}/5
                        </span>
                      </div>
                      {review.body ? (
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {review.body}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
                  <p className="text-sm text-muted">
                    No approved reviews yet for this model.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Similar laptops (up to 4) */}
        {product.similarLaptops.length > 0 ? (
          <section className="mt-14 border-t border-line pt-12">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                Similar laptops
              </h2>
              <Link
                href="/laptops"
                className="text-sm font-medium text-accent hover:text-accent-hover"
              >
                View all
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {product.similarLaptops.map((item) => (
                <LaptopCard key={item.id} laptop={item} siteUrl={siteUrl} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
