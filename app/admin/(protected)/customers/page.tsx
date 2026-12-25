import type { Metadata } from "next";
import { MessageCircle, Phone, Search } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  buttonVariants,
} from "@/components/ui";
import {
  LEAD_STATUS_LABELS,
  LEAD_TYPE_LABELS,
  buildCustomerWhatsAppHref,
  buildTelHref,
} from "@/lib/admin/step8-utils";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getCustomersGrouped } from "@/lib/data/admin-step8";
import { formatLeadReference } from "@/lib/leads/validation";

export const metadata: Metadata = {
  title: "Customers",
};

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdminPermission("customers");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const { customers, error } = await getCustomersGrouped(q);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Customers
        </h1>
        <p className="mt-1 text-sm text-muted">
          Leads grouped by mobile number showing each customer&apos;s full history.
        </p>
      </div>

      <form
        action="/admin/customers"
        className="flex max-w-md gap-2"
      >
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search name or mobile number"
          leftIcon={<Search className="h-4 w-4" />}
        />
        <Button type="submit" variant="outline" size="md">
          Search
        </Button>
      </form>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : customers.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted">
            No customers found.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {customers.map((customer) => (
            <Card key={customer.phone}>
              <CardHeader className="flex flex-col gap-3 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-lg">
                      {customer.latestName}
                    </CardTitle>
                    <Badge variant="outline" size="sm">
                      {customer.leadCount}{" "}
                      {customer.leadCount === 1 ? "request" : "requests"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    {customer.phone}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={buildTelHref(customer.phone)}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "h-9",
                    })}
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                  <a
                    href={buildCustomerWhatsAppHref(customer.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({
                      variant: "primary",
                      size: "sm",
                      className: "h-9",
                    })}
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                <ul className="divide-y divide-line">
                  {customer.leads.map((lead) => (
                    <li
                      key={lead.id}
                      className="flex flex-col gap-1 px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-muted">
                            {formatLeadReference(lead.id)}
                          </span>
                          <Badge variant="outline" size="sm">
                            {LEAD_TYPE_LABELS[lead.type]}
                          </Badge>
                          <Badge variant="neutral" size="sm">
                            {LEAD_STATUS_LABELS[lead.status]}
                          </Badge>
                          {lead.laptopLabel ? (
                            <span className="text-ink">{lead.laptopLabel}</span>
                          ) : null}
                        </div>
                        {lead.message ? (
                          <p className="mt-1 line-clamp-1 text-xs text-muted">
                            {lead.message}
                          </p>
                        ) : null}
                        {lead.staffNote ? (
                          <p className="mt-0.5 line-clamp-1 text-xs text-accent">
                            Note: {lead.staffNote}
                          </p>
                        ) : null}
                      </div>

                      <span className="shrink-0 text-xs text-muted">
                        {new Date(lead.createdAt).toLocaleDateString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          dateStyle: "medium",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
