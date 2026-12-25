"use client";

import * as React from "react";
import {
  ArrowRight,
  Calendar,
  Image as ImageIcon,
  MessageCircle,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardMedia,
  CardTitle,
  Input,
  Modal,
  Select,
  Skeleton,
  SkeletonCard,
  SkeletonText,
  ToastItem,
  useToast,
} from "@/components/ui";
import { siteConfig } from "@/lib/site-config";

const colorTokens = [
  { name: "bg", hex: "#FAFAF8", className: "bg-bg", role: "Page canvas" },
  { name: "surface", hex: "#FFFFFF", className: "bg-surface", role: "Cards, inputs, header" },
  { name: "ink", hex: "#141414", className: "bg-ink", role: "Primary text, headings" },
  { name: "muted", hex: "#5F5F5A", className: "bg-muted", role: "Secondary text, labels" },
  { name: "line", hex: "#E6E5E0", className: "bg-line", role: "Borders, dividers" },
  { name: "accent", hex: "#0F5C4D", className: "bg-accent", role: "Single brand accent" },
  { name: "accent-hover", hex: "#0B473C", className: "bg-accent-hover", role: "Accent hover state" },
];

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 border-t border-line py-12 first:border-t-0 first:pt-0 sm:py-16"
    >
      <div className="mb-8 max-w-2xl">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function StyleguideShowcase() {
  const { toast } = useToast();
  const [standardModalOpen, setStandardModalOpen] = React.useState(false);
  const [loadingModalOpen, setLoadingModalOpen] = React.useState(false);
  const [disabledModalOpen, setDisabledModalOpen] = React.useState(false);
  const [buttonSimLoading, setButtonSimLoading] = React.useState(false);
  const [skeletonLoading, setSkeletonLoading] = React.useState(true);

  const handleSimulatedAction = () => {
    setButtonSimLoading(true);
    window.setTimeout(() => {
      setButtonSimLoading(false);
      toast({
        variant: "accent",
        title: "Action completed",
        description: "Simulated loading state finished cleanly.",
      });
    }, 1200);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Page intro */}
      <header className="mb-12 max-w-2xl">
        <p className="text-xs font-medium tracking-wider text-muted uppercase">
          Design System — {siteConfig.name}
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Component &amp; Token Styleguide
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Reference for colours, typography, spacing, and interactive UI
          components. Built mobile-first with an 8px spacing grid, crisp thin
          borders, accessible contrast, and reduced-motion support. No prices,
          cart, payment, or delivery controls exist in this system.
        </p>

        {/* Jump links */}
        <nav
          aria-label="Styleguide sections"
          className="mt-6 flex flex-wrap gap-2"
        >
          {[
            ["tokens", "Tokens"],
            ["typography", "Typography"],
            ["buttons", "Button"],
            ["inputs", "Input"],
            ["selects", "Select"],
            ["badges", "Badge"],
            ["cards", "Card"],
            ["modals", "Modal"],
            ["toasts", "Toast"],
            ["skeletons", "Skeleton"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={`#${href}`}
              className="inline-flex h-8 items-center rounded-[var(--radius-control)] border border-line bg-surface px-3 text-xs font-medium text-muted transition-colors hover:border-ink/30 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      {/* 1. Design Tokens */}
      <Section
        id="tokens"
        title="Colour, Radius & Spacing Tokens"
        description="Defined in app/globals.css via Tailwind CSS v4 @theme. Use the accent colour sparingly for primary actions, focus rings, and active status."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {colorTokens.map((token) => (
            <div
              key={token.name}
              className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface"
            >
              <div
                className={`h-20 w-full border-b border-line ${token.className}`}
                aria-hidden="true"
              />
              <div className="p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <span className="font-mono text-xs font-medium text-ink">
                    --color-{token.name}
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {token.hex}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted">{token.role}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h3 className="font-display text-sm font-semibold text-ink">
              Corner Radius
            </h3>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-[var(--radius-control)] border border-line bg-bg" />
                <div>
                  <p className="text-xs font-medium text-ink">8px controls</p>
                  <p className="font-mono text-xs text-muted">--radius-control</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-[var(--radius-card)] border border-line bg-bg" />
                <div>
                  <p className="text-xs font-medium text-ink">12px cards</p>
                  <p className="font-mono text-xs text-muted">--radius-card</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h3 className="font-display text-sm font-semibold text-ink">
              8px Spacing Scale
            </h3>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              {[8, 16, 24, 32, 48, 64].map((px) => (
                <div key={px} className="flex flex-col items-center gap-1.5">
                  <div
                    className="rounded-sm bg-accent/85"
                    style={{ width: `${px}px`, height: "8px" }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] text-muted">{px}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {/* 2. Typography */}
      <Section
        id="typography"
        title="Typography"
        description="Manrope for headings and Inter for body copy, loaded with next/font/google. Tabular readability with comfortable line height."
      >
        <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <div className="border-b border-line pb-5">
            <p className="mb-2 font-mono text-xs text-muted">
              Display / H1 — Manrope 600, 36px (mobile 30px)
            </p>
            <p className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Explore laptops and visit the store
            </p>
          </div>
          <div className="border-b border-line pb-5">
            <p className="mb-2 font-mono text-xs text-muted">
              Heading / H2 — Manrope 600, 24px
            </p>
            <p className="font-display text-2xl font-semibold tracking-tight text-ink">
              In-store availability and hold requests
            </p>
          </div>
          <div className="border-b border-line pb-5">
            <p className="mb-2 font-mono text-xs text-muted">
              Subheading / H3 — Manrope 600, 18px
            </p>
            <p className="font-display text-lg font-semibold text-ink">
              Bring your requirements or book a timed visit
            </p>
          </div>
          <div>
            <p className="mb-2 font-mono text-xs text-muted">
              Body — Inter 400, 16px / 1.6 &amp; 14px muted
            </p>
            <p className="max-w-2xl text-base leading-relaxed text-ink">
              Browse specifications and ask us to hold a unit before you travel
              to the shop. Final selection and payment happen directly at the
              counter.
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Secondary metadata uses #5F5F5A on #FFFFFF (6.4:1 contrast) and
              #FAFAF8 (6.1:1 contrast) to maintain accessible readability on
              Android phone screens.
            </p>
          </div>
        </div>
      </Section>

      {/* 3. Button */}
      <Section
        id="buttons"
        title="Button"
        description="Minimum 44px touch target at default size (md) for Android mobile comfort. Includes hover, keyboard focus-visible, disabled, and loading states."
      >
        <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <div>
            <h3 className="mb-3 text-xs font-medium tracking-wider text-muted uppercase">
              Variants (hover or tab to test focus ring)
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" leftIcon={<MessageCircle className="h-4 w-4" />}>
                Primary
              </Button>
              <Button variant="secondary" leftIcon={<Calendar className="h-4 w-4" />}>
                Secondary
              </Button>
              <Button variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Outline
              </Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
            </div>
          </div>

          <div className="border-t border-line pt-6">
            <h3 className="mb-3 text-xs font-medium tracking-wider text-muted uppercase">
              Sizes
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" variant="outline">
                Small (36px)
              </Button>
              <Button size="md" variant="outline">
                Medium (44px)
              </Button>
              <Button size="lg" variant="outline">
                Large (48px)
              </Button>
              <Button size="icon" variant="outline" aria-label="Filter models">
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="border-t border-line pt-6">
            <h3 className="mb-3 text-xs font-medium tracking-wider text-muted uppercase">
              Disabled &amp; Loading States
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" disabled>
                Primary disabled
              </Button>
              <Button variant="outline" disabled>
                Outline disabled
              </Button>
              <Button variant="primary" loading loadingText="Submitting…">
                Submit hold
              </Button>
              <Button variant="outline" loading loadingText="Checking…">
                Check stock
              </Button>
              <Button
                variant="secondary"
                loading={buttonSimLoading}
                loadingText="Working…"
                onClick={handleSimulatedAction}
              >
                Test loading click
              </Button>
            </div>
          </div>
        </div>
      </Section>

      {/* 4. Input */}
      <Section
        id="inputs"
        title="Input"
        description="44px height, 8px radius, native keyboard compatibility on Android, and explicit helper, error, disabled, and loading states."
      >
        <div className="grid grid-cols-1 gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-6 md:grid-cols-2">
          <Input
            label="Full name"
            placeholder="e.g. Aarav Nair"
            helperText="Used to label your in-store hold slip."
            required
          />
          <Input
            label="Search laptops"
            placeholder="Model, brand, or processor"
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Input
            label="Mobile number (validation error)"
            defaultValue="9876"
            error="Enter a valid 10-digit Indian mobile number."
          />
          <Input
            label="Checking availability (loading)"
            defaultValue="ThinkPad E14"
            loading
            helperText="Querying store inventory status…"
          />
          <Input
            label="Store branch (disabled)"
            defaultValue={siteConfig.name}
            disabled
            helperText="Single physical showroom location."
          />
        </div>
      </Section>

      {/* 5. Select */}
      <Section
        id="selects"
        title="Select"
        description="Native <select> element styled to match Input so Android users get crisp OS picker ergonomics."
      >
        <div className="grid grid-cols-1 gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-6 md:grid-cols-2">
          <Select
            label="Preferred visit day"
            placeholder="Choose a day"
            options={[
              { value: "today", label: "Today (Walk-in)" },
              { value: "tomorrow", label: "Tomorrow" },
              { value: "weekend", label: "This weekend" },
            ]}
            helperText="No advance payment required."
          />
          <Select
            label="RAM filter (loading)"
            loading
            options={[{ value: "16gb", label: "16 GB" }]}
            helperText="Refreshing available configurations…"
          />
          <Select
            label="Visit slot (error)"
            placeholder="Select a time slot"
            error="Please pick a time slot during store hours."
            options={[
              { value: "morning", label: "11:00 AM – 1:00 PM" },
              { value: "evening", label: "5:00 PM – 7:30 PM" },
            ]}
          />
          <Select
            label="Brand (disabled)"
            defaultValue="all"
            disabled
            options={[{ value: "all", label: "All brands in store" }]}
          />
        </div>
      </Section>

      {/* 6. Badge */}
      <Section
        id="badges"
        title="Badge"
        description="Restrained status chips for store availability and filter metadata. Interactive badges support hover and focus-visible rings."
      >
        <div className="flex flex-col gap-5 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="accent" dot>
              In store
            </Badge>
            <Badge variant="neutral" dot>
              Demo unit
            </Badge>
            <Badge variant="warning" dot>
              On hold
            </Badge>
            <Badge variant="danger" dot>
              Out of stock
            </Badge>
            <Badge variant="outline">16 GB RAM</Badge>
            <Badge variant="neutral" size="sm">
              Compact
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-line pt-5">
            <Badge variant="neutral" interactive>
              Interactive (hover / focus)
            </Badge>
            <Badge variant="accent" dot loading>
              Syncing status
            </Badge>
            <Badge variant="neutral" disabled>
              Disabled badge
            </Badge>
            <Badge variant="outline" interactive disabled>
              Disabled filter
            </Badge>
          </div>
        </div>
      </Section>

      {/* 7. Card */}
      <Section
        id="cards"
        title="Card"
        description="12px radius, thin #E6E5E0 border, very soft shadow. Media container reserves a 16:10 frame for real product photography. Shown in default/interactive, loading, and disabled states."
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Interactive card */}
          <Card interactive className="flex flex-col">
            <CardMedia className="flex flex-col items-center justify-center gap-2 text-muted">
              <ImageIcon className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
              <span className="text-xs font-medium">
                16:10 real product photo slot
              </span>
            </CardMedia>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted uppercase">
                  Brand Placeholder
                </span>
                <Badge variant="accent" size="sm" dot>
                  In store
                </Badge>
              </div>
              <CardTitle>Interactive card preview</CardTitle>
              <CardDescription>
                Hover or focus with keyboard to inspect the subtle border and
                shadow shift.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <p className="text-xs text-muted">
                Specs summary line — no price displayed
              </p>
            </CardContent>
            <CardFooter className="mt-auto">
              <span className="text-xs font-medium text-muted">
                View in showroom
              </span>
              <ArrowRight className="h-4 w-4 text-ink" aria-hidden="true" />
            </CardFooter>
          </Card>

          {/* Loading card */}
          <Card loading aria-label="Loading card preview" />

          {/* Disabled card */}
          <Card disabled className="flex flex-col">
            <CardMedia className="flex flex-col items-center justify-center gap-2 text-muted">
              <ImageIcon className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
              <span className="text-xs font-medium">Unavailable slot</span>
            </CardMedia>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted uppercase">
                  Brand Placeholder
                </span>
                <Badge variant="neutral" size="sm" disabled>
                  On hold
                </Badge>
              </div>
              <CardTitle>Disabled card state</CardTitle>
              <CardDescription>
                Used when a unit is reserved or temporarily unavailable for
                action.
              </CardDescription>
            </CardHeader>
            <CardFooter className="mt-auto">
              <span className="text-xs font-medium text-muted">
                Action paused
              </span>
            </CardFooter>
          </Card>
        </div>
      </Section>

      {/* 8. Modal */}
      <Section
        id="modals"
        title="Modal"
        description="Accessible dialog rendered in a portal with Escape close, focus restoration, solid surface (no glassmorphism), and reduced-motion Framer Motion transitions."
      >
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <Button variant="primary" onClick={() => setStandardModalOpen(true)}>
            Open standard modal
          </Button>
          <Button variant="outline" onClick={() => setLoadingModalOpen(true)}>
            Open loading modal
          </Button>
          <Button variant="outline" onClick={() => setDisabledModalOpen(true)}>
            Open disabled modal
          </Button>
        </div>

        <Modal
          open={standardModalOpen}
          onClose={() => setStandardModalOpen(false)}
          title="Request an in-store hold"
          description="Example modal layout. Actual hold booking will be built in a later step."
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => setStandardModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setStandardModalOpen(false);
                  toast({
                    variant: "accent",
                    title: "Modal confirmed",
                    description: "Hold confirmation toast example.",
                  });
                }}
              >
                Confirm preview
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <Input
              label="Your name"
              placeholder="Enter your name"
              helperText="Bring a matching phone number when visiting the shop."
            />
            <Select
              label="Expected visit window"
              options={[
                { value: "today-evening", label: "Today, 5:00 PM – 8:00 PM" },
                { value: "tomorrow", label: "Tomorrow during store hours" },
              ]}
            />
          </div>
        </Modal>

        <Modal
          open={loadingModalOpen}
          onClose={() => setLoadingModalOpen(false)}
          title="Saving hold request"
          description="Dismissal controls lock automatically while loading is true."
          loading
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => setLoadingModalOpen(false)}
              >
                Stop preview
              </Button>
              <Button variant="primary" loading loadingText="Saving…">
                Save
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-muted">
            While a network request is active, the Escape key and close button
            are disabled so users do not accidentally interrupt submission. Use
            the Stop preview button above to close this demo.
          </p>
        </Modal>

        <Modal
          open={disabledModalOpen}
          onClose={() => setDisabledModalOpen(false)}
          title="Disabled modal state"
          description="Surface is dimmed and actions are locked while a prerequisite completes."
          disabled
          footer={
            <Button
              variant="outline"
              onClick={() => setDisabledModalOpen(false)}
            >
              Close preview
            </Button>
          }
        >
          <Input label="Hold reference" defaultValue="HOLD-0001" disabled />
        </Modal>
      </Section>

      {/* 9. Toast */}
      <Section
        id="toasts"
        title="Toast"
        description="Hover pauses auto-dismiss. Positioned full-width at the bottom on mobile and bottom-right on desktop. Includes default, accent, error, loading, and disabled states."
      >
        <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              onClick={() =>
                toast({
                  variant: "default",
                  title: "Request noted",
                  description: "Our team can help with your laptop enquiry.",
                })
              }
            >
              Show default toast
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                toast({
                  variant: "accent",
                  title: "Visit slot noted",
                  description: "We look forward to seeing you in store.",
                })
              }
            >
              Show accent toast
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast({
                  variant: "error",
                  title: "Could not send enquiry",
                  description: "Check your connection and try again.",
                  actionLabel: "Retry",
                  onAction: () => {},
                })
              }
            >
              Show error toast
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast({
                  variant: "loading",
                  title: "Updating hold status…",
                  description: "This stays visible until dismissed or updated.",
                })
              }
            >
              Show loading toast
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-line pt-6 md:grid-cols-2">
            <ToastItem
              staticPreview
              item={{
                id: "preview-default",
                variant: "default",
                title: "Default static preview",
                description: "Neutral border with subtle elevation.",
                actionLabel: "Undo",
                onAction: () => {},
              }}
            />
            <ToastItem
              staticPreview
              item={{
                id: "preview-accent",
                variant: "accent",
                title: "Accent static preview",
                description: "Used for completed hold or visit requests.",
              }}
            />
            <ToastItem
              staticPreview
              item={{
                id: "preview-loading",
                variant: "loading",
                title: "Loading static preview",
                description: "Action button is locked while busy.",
                actionLabel: "Retry",
                onAction: () => {},
              }}
            />
            <ToastItem
              staticPreview
              item={{
                id: "preview-disabled",
                variant: "default",
                title: "Disabled static preview",
                description: "Dimmed state with interactions locked.",
                disabled: true,
                actionLabel: "Dismiss",
                onAction: () => {},
              }}
            />
          </div>
        </div>
      </Section>

      {/* 10. Skeleton */}
      <Section
        id="skeletons"
        title="Skeleton"
        description="Neutral pulse placeholders that match the final layout geometry and pause automatically under prefers-reduced-motion."
      >
        <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Toggle between loading and loaded state:
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSkeletonLoading((prev) => !prev)}
            >
              {skeletonLoading ? "Show loaded content" : "Show loading skeleton"}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line p-4">
              <span className="text-xs font-medium text-muted">
                Toggleable skeleton
              </span>
              <Skeleton loading={skeletonLoading} className="h-5 w-36">
                <p className="font-display text-base font-semibold text-ink">
                  Loaded heading text
                </p>
              </Skeleton>
              {skeletonLoading ? (
                <SkeletonText lines={2} />
              ) : (
                <p className="text-sm text-muted">
                  Ready for live Supabase data in a future step.
                </p>
              )}
            </div>

            <SkeletonCard />

            <div className="flex flex-col gap-3">
              <SkeletonCard disabled />
              <span className="text-xs text-muted">
                Disabled / paused shimmer state
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Skeleton interactive className="h-10 w-40" aria-label="Interactive skeleton slot" />
            <span className="text-xs text-muted">
              Interactive slot (hover or focus with keyboard)
            </span>
          </div>
        </div>
      </Section>
    </div>
  );
}
