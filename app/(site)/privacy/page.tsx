import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How we handle your contact details for enquiries, holds, and store visits.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-xs font-medium tracking-wider text-muted uppercase">
        Privacy Policy
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">
        How we use your details
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
        {siteConfig.shopName} collects only the information you submit in our
        enquiry, hold, visit booking, and stock alert forms: your name, mobile
        number, preferred branch or time, and any optional message or budget
        note.
      </p>

      <div className="mt-8 flex flex-col gap-6 border-t border-line pt-8 text-sm leading-relaxed text-muted">
        <section>
          <h2 className="font-display text-lg font-semibold text-ink">
            Why we collect it
          </h2>
          <p className="mt-2">
            We use your mobile number solely to reply to your enquiry, confirm a
            24-hour in-store hold, coordinate your scheduled store visit, or let
            you know when a requested laptop arrives.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-ink">
            No online payments or ad sharing
          </h2>
          <p className="mt-2">
            We do not accept online payments, store card details, or sell your
            contact details to third-party advertisers.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-ink">
            Request removal
          </h2>
          <p className="mt-2">
            To ask us to delete a previous request or phone number, contact us
            at{" "}
            <a
              href={siteConfig.phoneLink}
              className="font-medium text-ink underline underline-offset-2 hover:text-accent"
            >
              {siteConfig.phone}
            </a>{" "}
            or{" "}
            <a
              href={`mailto:${siteConfig.email}`}
              className="font-medium text-ink underline underline-offset-2 hover:text-accent"
            >
              {siteConfig.email}
            </a>
            .
          </p>
        </section>
      </div>

      <div className="mt-10">
        <Link
          href="/laptops"
          className={buttonVariants({ variant: "outline", size: "md" })}
        >
          Back to laptops
        </Link>
      </div>
    </article>
  );
}
