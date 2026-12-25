import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Image as ImageIcon,
  Laptop,
  MessageCircle,
  Phone,
  Plus,
} from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  buttonVariants,
} from "@/components/ui";
import {
  LEAD_STATUS_LABELS,
  LEAD_TYPE_LABELS,
  buildCustomerWhatsAppHref,
  buildTelHref,
  getHoldCountdown,
} from "@/lib/admin/step8-utils";
import { requireAdmin } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/roles";
import { getDashboardSummary } from "@/lib/data/admin-step8";
import { formatLeadReference } from "@/lib/leads/validation";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export const dynamic = "force-dynamic";

const STATUS_BADGE = {
  new: "accent",
  contacted: "warning",
  visit: "neutral",
  bought: "accent",
  closed: "outline",
} as const;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const { profile } = await requireAdmin();
  const summary = await getDashboardSummary();
  const isForbidden = params.error === "forbidden";

  const metrics = [
    {
      label: "New leads",
      value: summary.newLeadsCount,
      href: "/admin/leads?status=new",
    },
    {
      label: "Today's visits (IST)",
      value: summary.todaysVisitsCount,
      href: "/admin/leads?tab=visit",
    },
    {
      label: "Active holds",
      value: summary.activeHoldsCount,
      href: "/admin/leads?tab=hold",
    },
    {
      label: "Low stock laptops",
      value: summary.lowStockCount,
      href: profile.role === "owner" ? "/admin/laptops?lowStock=1" : "/admin/stock",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {isForbidden ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#F3C6C6] bg-[#FDECEC] px-4 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            You do not have permission to open that section.{" "}
            {profile.role === "staff"
              ? "Staff accounts can use dashboard, leads, customers, and stock only."
              : null}
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            Live store counts ({getRoleLabel(profile.role)} view).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profile.role === "owner" ? (
            <Link
              href="/admin/laptops/new"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add laptop</span>
            </Link>
          ) : null}

          <Link
            href="/admin/leads"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <span>Open leads</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Quick actions for owner: add laptop, photos & home banners */}
      {profile.role === "owner" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link href="/admin/laptops/new" className="group">
            <Card interactive className="flex items-center gap-3.5 p-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-ink text-white">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Add new laptop</p>
                <p className="truncate text-xs text-muted">
                  Specs, photos &amp; branch stock
                </p>
              </div>
            </Card>
          </Link>

          <Link href="/admin/laptops" className="group">
            <Card interactive className="flex items-center gap-3.5 p-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-line bg-[#FAFAFA] text-ink">
                <Laptop className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Manage laptops</p>
                <p className="truncate text-xs text-muted">
                  Edit, publish &amp; upload photos
                </p>
              </div>
            </Card>
          </Link>

          <Link href="/admin/banners" className="group">
            <Card interactive className="flex items-center gap-3.5 p-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-line bg-[#FAFAFA] text-ink">
                <ImageIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Home banners</p>
                <p className="truncate text-xs text-muted">
                  Upload &amp; reorder slider banners
                </p>
              </div>
            </Card>
          </Link>
        </div>
      ) : null}

      {summary.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]"
        >
          {summary.error}
        </div>
      ) : null}

      {/* 4 Real count cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metrics.map((m) => (
          <Link key={m.label} href={m.href} className="group">
            <Card interactive className="h-full p-5">
              <p className="text-xs font-medium text-muted uppercase">
                {m.label}
              </p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">
                {m.value}
              </p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Latest 10 leads */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-line p-5">
          <CardTitle className="text-lg">Latest 10 leads</CardTitle>
          <Link
            href="/admin/leads"
            className="text-xs font-medium text-accent hover:text-accent-hover"
          >
            View all
          </Link>
        </CardHeader>

        <CardContent className="p-0">
          {summary.latestLeads.length === 0 ? (
            <p className="p-6 text-sm text-muted">
              No leads received yet.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {summary.latestLeads.map((lead) => {
                const hold =
                  lead.type === "hold"
                    ? getHoldCountdown(lead.holdExpiresAt, lead.status)
                    : null;
                const waHref = buildCustomerWhatsAppHref(
                  lead.phone,
                  `Hi ${lead.name}, this is regarding your ${LEAD_TYPE_LABELS[lead.type].toLowerCase()} (${formatLeadReference(lead.id)})${lead.laptopLabel ? ` for ${lead.laptopLabel}` : ""}.`
                );

                return (
                  <li
                    key={lead.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink">{lead.name}</span>
                        <Badge variant={STATUS_BADGE[lead.status]} size="sm" dot>
                          {LEAD_STATUS_LABELS[lead.status]}
                        </Badge>
                        <Badge variant="outline" size="sm">
                          {LEAD_TYPE_LABELS[lead.type]}
                        </Badge>
                        {hold ? (
                          <Badge
                            variant={hold.expired ? "danger" : "warning"}
                            size="sm"
                          >
                            {hold.label}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-xs text-muted">
                        {lead.phone}
                        {lead.laptopLabel ? ` · ${lead.laptopLabel}` : ""}
                        {lead.branchName ? ` · ${lead.branchName}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={buildTelHref(lead.phone)}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                          className: "h-9 px-3",
                        })}
                        aria-label={`Call ${lead.name}`}
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Call</span>
                      </a>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonVariants({
                          variant: "primary",
                          size: "sm",
                          className: "h-9 px-3",
                        })}
                        aria-label={`WhatsApp ${lead.name}`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
