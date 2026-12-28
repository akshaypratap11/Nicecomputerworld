import type { Metadata } from "next";
import { ArrowUpRight, Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, buttonVariants } from "@/components/ui";
import { EnquiryForm } from "@/components/site";
import { getBranches } from "@/lib/data/branches";
import { getWhatsAppUrl, siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Visit NCworld (Nice Computer World) Gajraula",
  description:
    "Find NCworld (NC World / Nice Computer World) Gajraula Chopla store address, timings, Google Maps link, phone number, and send an enquiry before visiting.",
  alternates: {
    canonical: "/visit",
  },
};

export const dynamic = "force-dynamic";

export default async function VisitStorePage() {
  const { branches } = await getBranches();
  const whatsAppUrl = getWhatsAppUrl(
    "Hi, I would like to visit your store and check available laptops."
  );

  return (
    <div className="bg-bg">
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            Visit Store
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Come test laptops in person
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Walk in during store hours or send us a quick enquiry first so our
            staff can keep matching models ready.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left: Address, Map, Timings, Contact */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            {branches.length > 0 ? (
              branches.map((branch, index) => (
                <Card key={branch.id}>
                  <CardHeader className="p-6 pb-0">
                    <CardTitle>
                      {index === 0 ? siteConfig.shopName : branch.name}
                    </CardTitle>
                    <CardDescription>
                      {index === 0
                        ? `${siteConfig.address.line1}, ${siteConfig.address.line2}, ${siteConfig.address.cityStatePin}`
                        : branch.address}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4 p-6 pt-4">
                    {branch.timings ? (
                      <p className="flex items-start gap-2 text-sm text-muted">
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0 text-muted/80"
                          aria-hidden="true"
                        />
                        <span>{branch.timings}</span>
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-2.5">
                      <a
                        href={branch.phone ? `tel:${branch.phone.replace(/\s+/g, "")}` : siteConfig.phoneLink}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        <span>{branch.phone || siteConfig.phone}</span>
                      </a>
                      <a
                        href={index === 0 ? siteConfig.mapUrl : branch.map_url || siteConfig.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        <span>Google Maps</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardHeader className="p-6 pb-0">
                  <CardTitle>{siteConfig.shopName}</CardTitle>
                  <CardDescription>
                    {siteConfig.address.line1}, {siteConfig.address.line2},{" "}
                    {siteConfig.address.cityStatePin}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-5 p-6 pt-4">
                  <ul className="flex flex-col gap-2">
                    {siteConfig.timings.map((entry) => (
                      <li
                        key={entry.days}
                        className="flex items-center gap-2 text-sm text-muted"
                      >
                        <Clock
                          className="h-4 w-4 shrink-0 text-muted/80"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="font-medium text-ink">
                            {entry.days}:
                          </span>{" "}
                          {entry.hours}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-col gap-2.5">
                    <a
                      href={siteConfig.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                        fullWidth: true,
                      })}
                    >
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      <span>Open in Google Maps</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "flex-1",
                })}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp us</span>
              </a>
              <a
                href={siteConfig.phoneLink}
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "flex-1",
                })}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call {siteConfig.phone}</span>
              </a>
            </div>
          </div>

          {/* Right: General Enquiry Form */}
          <div className="lg:col-span-7">
            <Card>
              <CardHeader className="p-6 pb-0 sm:p-8 sm:pb-0">
                <CardTitle className="text-2xl">Send an enquiry</CardTitle>
                <CardDescription>
                  Ask about stock, specifications, or which models fit your
                  work. No online payment required.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 sm:p-8">
                <EnquiryForm />
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
