"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Phone,
  Search,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Modal,
  Select,
  buttonVariants,
  useToast,
} from "@/components/ui";
import {
  releaseHoldAction,
  updateLeadAction,
} from "@/app/admin/step8-actions";
import {
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
  LEAD_TABS,
  LEAD_TAB_LABELS,
  LEAD_TYPE_LABELS,
  buildCustomerWhatsAppHref,
  buildTelHref,
  getHoldCountdown,
  type LeadsFilterParams,
} from "@/lib/admin/step8-utils";
import type { AdminLeadItem } from "@/lib/data/admin-step8";
import { formatLeadReference } from "@/lib/leads/validation";
import { cn } from "@/lib/cn";
import type { Branch, LeadStatus } from "@/types/database";

export interface LeadsClientProps {
  items: AdminLeadItem[];
  branches: Branch[];
  params: LeadsFilterParams;
  totalCount: number;
  totalPages: number;
  page: number;
  isOwner: boolean;
  error: string | null;
}

const STATUS_BADGE = {
  new: "accent",
  contacted: "warning",
  visit: "neutral",
  bought: "accent",
  closed: "outline",
} as const;

function buildLeadsHref(params: LeadsFilterParams): string {
  const sp = new URLSearchParams();
  if (params.tab !== "all") sp.set("tab", params.tab);
  if (params.q) sp.set("q", params.q);
  if (params.status) sp.set("status", params.status);
  if (params.branch) sp.set("branch", params.branch);
  if (params.date) sp.set("date", params.date);
  if (params.dueToday) sp.set("dueToday", "1");
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/admin/leads?${qs}` : "/admin/leads";
}

function formatIst(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function LeadsClient({
  items,
  branches,
  params,
  totalCount,
  totalPages,
  page,
  isOwner,
  error,
}: LeadsClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [searchText, setSearchText] = React.useState(params.q);
  const [selected, setSelected] = React.useState<AdminLeadItem | null>(null);
  const [editStatus, setEditStatus] = React.useState<LeadStatus>("new");
  const [editNote, setEditNote] = React.useState("");
  const [editFollowUp, setEditFollowUp] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [releasing, setReleasing] = React.useState(false);

  const navigate = (next: LeadsFilterParams) => {
    router.push(buildLeadsHref(next));
  };

  const openDetail = (lead: AdminLeadItem) => {
    setSelected(lead);
    setEditStatus(lead.status);
    setEditNote(lead.staffNote ?? "");
    setEditFollowUp(lead.followUpOn ?? "");
  };

  const handleSaveDetail = async () => {
    if (!selected) return;
    setSaving(true);
    const res = await updateLeadAction({
      id: selected.id,
      status: editStatus,
      staffNote: editNote,
      followUpOn: editFollowUp,
    });
    setSaving(false);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not save lead",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    toast({ variant: "accent", title: "Lead updated" });
    setSelected(null);
    router.refresh();
  };

  const handleReleaseHold = async (leadId: string) => {
    setReleasing(true);
    const res = await releaseHoldAction(leadId);
    setReleasing(false);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not release hold",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    toast({ variant: "accent", title: "Hold released" });
    setSelected(null);
    router.refresh();
  };

  const getWhatsAppLink = (lead: AdminLeadItem) => {
    const ref = formatLeadReference(lead.id);
    if (lead.readyToNotify) {
      return buildCustomerWhatsAppHref(
        lead.phone,
        `Hi ${lead.name}, good news! ${lead.laptopLabel ?? "The laptop you requested"} is now back in stock at our store. Reply here if you would like us to hold one for you. (${ref})`
      );
    }
    return buildCustomerWhatsAppHref(
      lead.phone,
      `Hi ${lead.name}, this is regarding your ${LEAD_TYPE_LABELS[lead.type].toLowerCase()} (${ref})${lead.laptopLabel ? ` for ${lead.laptopLabel}` : ""}.`
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Leads
          </h1>
          <p className="mt-1 text-sm text-muted">
            {totalCount} {totalCount === 1 ? "lead" : "leads"} matching current filters
          </p>
        </div>

        {isOwner ? (
          <a
            href="/admin/leads/export"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
        ) : null}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-line pb-2">
        {LEAD_TABS.map((tab) => {
          const active = params.tab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => navigate({ ...params, tab, page: 1 })}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-[var(--radius-control)] px-3.5 text-sm font-medium whitespace-nowrap transition-colors",
                active
                  ? "bg-ink text-white"
                  : "text-muted hover:bg-[#F0EFEA] hover:text-ink"
              )}
            >
              {LEAD_TAB_LABELS[tab]}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 lg:grid-cols-12 lg:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ ...params, q: searchText.trim(), page: 1 });
          }}
          className="flex gap-2 lg:col-span-4"
        >
          <Input
            type="search"
            placeholder="Search name or phone"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Button type="submit" variant="outline" size="md">
            Go
          </Button>
        </form>

        <div className="lg:col-span-2">
          <Select
            aria-label="Filter by status"
            value={params.status}
            onChange={(e) =>
              navigate({
                ...params,
                status: e.target.value as LeadStatus | "",
                page: 1,
              })
            }
            options={[
              { value: "", label: "All statuses" },
              ...LEAD_STATUSES.map((s) => ({
                value: s,
                label: LEAD_STATUS_LABELS[s],
              })),
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            aria-label="Filter by branch"
            value={params.branch}
            onChange={(e) =>
              navigate({ ...params, branch: e.target.value, page: 1 })
            }
            options={[
              { value: "", label: "All branches" },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <Input
            type="date"
            aria-label="Filter by date"
            value={params.date}
            onChange={(e) =>
              navigate({ ...params, date: e.target.value, page: 1 })
            }
          />
        </div>

        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-line bg-bg px-3 text-xs font-medium text-ink lg:col-span-2">
          <input
            type="checkbox"
            checked={params.dueToday}
            onChange={(e) =>
              navigate({ ...params, dueToday: e.target.checked, page: 1 })
            }
            className="h-4 w-4 rounded border-line accent-[#0F5C4D]"
          />
          <span>Due today</span>
        </label>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-8 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            No leads found
          </p>
          <p className="mt-1 text-sm text-muted">
            Try clearing one of the filters.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface md:block">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-line bg-[#F6F5F1] text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Type / Info</th>
                  <th className="px-4 py-3">Laptop</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created (IST)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((lead) => {
                  const hold =
                    lead.type === "hold"
                      ? getHoldCountdown(lead.holdExpiresAt, lead.status)
                      : null;

                  return (
                    <tr key={lead.id} className="hover:bg-[#FAFAF8]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{lead.name}</p>
                        <p className="font-mono text-xs text-muted">{lead.phone}</p>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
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
                          {lead.readyToNotify ? (
                            <Badge variant="accent" size="sm" dot>
                              Ready to notify
                            </Badge>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-muted">
                        {lead.laptopLabel ?? "General enquiry"}
                      </td>

                      <td className="px-4 py-3">
                        <Badge variant={STATUS_BADGE[lead.status]} size="sm" dot>
                          {LEAD_STATUS_LABELS[lead.status]}
                        </Badge>
                      </td>

                      <td className="px-4 py-3 text-xs text-muted">
                        {formatIst(lead.createdAt)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9"
                            onClick={() => openDetail(lead)}
                          >
                            Manage
                          </Button>
                          <a
                            href={buildTelHref(lead.phone)}
                            aria-label={`Call ${lead.name}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "icon",
                              className: "h-9 w-9",
                            })}
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          <a
                            href={getWhatsAppLink(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${lead.name}`}
                            className={buttonVariants({
                              variant: "primary",
                              size: "icon",
                              className: "h-9 w-9",
                            })}
                          >
                            <MessageCircle
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {items.map((lead) => {
              const hold =
                lead.type === "hold"
                  ? getHoldCountdown(lead.holdExpiresAt, lead.status)
                  : null;

              return (
                <div
                  key={lead.id}
                  className="rounded-[var(--radius-card)] border border-line bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-ink">{lead.name}</p>
                      <p className="font-mono text-xs text-muted">{lead.phone}</p>
                    </div>
                    <Badge variant={STATUS_BADGE[lead.status]} size="sm" dot>
                      {LEAD_STATUS_LABELS[lead.status]}
                    </Badge>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                    {lead.readyToNotify ? (
                      <Badge variant="accent" size="sm" dot>
                        Ready to notify
                      </Badge>
                    ) : null}
                  </div>

                  {lead.laptopLabel ? (
                    <p className="mt-2 text-xs text-muted">{lead.laptopLabel}</p>
                  ) : null}

                  <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 flex-1"
                      onClick={() => openDetail(lead)}
                    >
                      Manage
                    </Button>
                    <a
                      href={buildTelHref(lead.phone)}
                      aria-label={`Call ${lead.name}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "icon",
                        className: "h-9 w-9",
                      })}
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={getWhatsAppLink(lead)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp ${lead.name}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "icon",
                        className: "h-9 w-9",
                      })}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <Link
            href={buildLeadsHref({ ...params, page: Math.max(1, page - 1) })}
            aria-disabled={page <= 1}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              page <= 1 && "pointer-events-none opacity-45"
            )}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </Link>
          <span className="px-3 text-sm text-muted">
            Page {page} of {totalPages}
          </span>
          <Link
            href={buildLeadsHref({
              ...params,
              page: Math.min(totalPages, page + 1),
            })}
            aria-disabled={page >= totalPages}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              page >= totalPages && "pointer-events-none opacity-45"
            )}
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* Detail panel modal */}
      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} — ${LEAD_TYPE_LABELS[selected.type]}` : "Lead"}
        description={
          selected
            ? `${formatLeadReference(selected.id)} · ${selected.phone}`
            : undefined
        }
        size="lg"
        footer={
          selected ? (
            <>
              {selected.type === "hold" &&
              selected.status !== "closed" &&
              selected.status !== "bought" ? (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  loading={releasing}
                  onClick={() => void handleReleaseHold(selected.id)}
                >
                  Release hold
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelected(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={saving}
                onClick={() => void handleSaveDetail()}
              >
                Save update
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <a
                href={buildTelHref(selected.phone)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call {selected.phone}</span>
              </a>
              <a
                href={getWhatsAppLink(selected)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "primary", size: "sm" })}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>
                  {selected.readyToNotify ? "Notify on WhatsApp" : "WhatsApp"}
                </span>
              </a>
            </div>

            {selected.readyToNotify ? (
              <div className="rounded-[var(--radius-control)] border border-[#C7DDD6] bg-[#EAF3F0] px-3.5 py-2.5 text-xs text-ink">
                <strong>Ready to notify:</strong> {selected.laptopLabel} is back
                in stock. Click <em>Notify on WhatsApp</em> to open a prefilled
                message (never sent automatically).
              </div>
            ) : null}

            <dl className="grid grid-cols-1 gap-3 rounded-[var(--radius-control)] border border-line bg-bg p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Laptop</dt>
                <dd className="font-medium text-ink">
                  {selected.laptopLabel ?? "General enquiry"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Branch</dt>
                <dd className="font-medium text-ink">
                  {selected.branchName ?? "—"}
                </dd>
              </div>
              {selected.budget ? (
                <div>
                  <dt className="text-xs text-muted">Budget note</dt>
                  <dd className="font-medium text-ink">{selected.budget}</dd>
                </div>
              ) : null}
              {selected.visitAt ? (
                <div>
                  <dt className="text-xs text-muted">Visit time (IST)</dt>
                  <dd className="font-medium text-ink">
                    {formatIst(selected.visitAt)}
                  </dd>
                </div>
              ) : null}
              {selected.holdExpiresAt ? (
                <div>
                  <dt className="text-xs text-muted">Hold expires (IST)</dt>
                  <dd className="font-medium text-ink">
                    {formatIst(selected.holdExpiresAt)}
                  </dd>
                </div>
              ) : null}
              {selected.message ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">Customer message</dt>
                  <dd className="mt-1 whitespace-pre-line text-ink">
                    {selected.message}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as LeadStatus)}
                options={LEAD_STATUSES.map((s) => ({
                  value: s,
                  label: LEAD_STATUS_LABELS[s],
                }))}
              />
              <Input
                label="Follow-up date"
                type="date"
                value={editFollowUp}
                onChange={(e) => setEditFollowUp(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="staff-note" className="text-sm font-medium text-ink">
                Staff note
              </label>
              <textarea
                id="staff-note"
                rows={3}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Add call notes, customer preferences, or next step…"
                className="w-full rounded-[var(--radius-control)] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
              />
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
