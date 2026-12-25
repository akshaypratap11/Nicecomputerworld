import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Phone } from "lucide-react";
import { getBranches } from "@/lib/data/branches";
import { siteConfig } from "@/lib/site-config";
import { BrandLogo } from "./BrandLogo";

export async function Footer() {
  const currentYear = new Date().getFullYear();
  const { branches } = await getBranches();
  const primaryBranch = branches[0] ?? null;

  const phoneDisplay = primaryBranch?.phone?.trim() || siteConfig.phoneDisplay;
  const phoneHref = primaryBranch?.phone?.trim()
    ? `tel:${primaryBranch.phone.replace(/\s+/g, "")}`
    : siteConfig.phoneHref;
  const mapUrl = primaryBranch?.map_url?.trim() || siteConfig.mapUrl;

  return (
    <footer className="border-t border-[#EAECF4] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          {/* Shop identity */}
          <div className="md:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-[var(--radius-control)] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <BrandLogo />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              {siteConfig.tagline}
            </p>
          </div>

          {/* Address & Map link */}
          <div className="md:col-span-4">
            <h2 className="font-display text-sm font-semibold text-ink">
              Store Address
            </h2>
            <address className="mt-3 flex flex-col gap-1 text-sm not-italic leading-relaxed text-muted">
              {primaryBranch ? (
                <>
                  <span className="font-medium text-ink">{primaryBranch.name}</span>
                  <span>{primaryBranch.address}</span>
                </>
              ) : (
                <>
                  <span>{siteConfig.address.line1}</span>
                  <span>{siteConfig.address.line2}</span>
                  <span>{siteConfig.address.cityStatePin}</span>
                </>
              )}
            </address>
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-[var(--radius-control)] text-sm font-medium text-accent underline-offset-4 transition-colors hover:text-accent-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open in Google Maps</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>

          {/* Timings & Phone */}
          <div className="flex flex-col gap-6 md:col-span-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-ink">
                Store Timings
              </h2>
              {primaryBranch?.timings ? (
                <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted/80"
                    aria-hidden="true"
                  />
                  <span>{primaryBranch.timings}</span>
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {siteConfig.timings.map((entry) => (
                    <li
                      key={entry.days}
                      className="flex items-start gap-2 text-sm text-muted"
                    >
                      <Clock
                        className="mt-0.5 h-4 w-4 shrink-0 text-muted/80"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="font-medium text-ink">{entry.days}:</span>{" "}
                        {entry.hours}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-ink">
                Phone
              </h2>
              <a
                href={phoneHref}
                className="mt-2 inline-flex items-center gap-2 rounded-[var(--radius-control)] text-sm font-medium text-ink transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Phone className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span>{phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar: policy links */}
        <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            © {currentYear} {siteConfig.name}. In-store purchase only.
          </p>

          <nav aria-label="Policies" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {siteConfig.policyLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-[var(--radius-control)] text-xs font-medium text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
