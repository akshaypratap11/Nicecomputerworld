import { z } from "zod";
import type { LeadStatus, LeadType } from "@/types/database";

export const LEAD_TABS = [
  "all",
  "enquiry",
  "hold",
  "visit",
  "stock_alert",
] as const;
export type LeadTab = (typeof LEAD_TABS)[number];

export const LEAD_TAB_LABELS: Record<LeadTab, string> = {
  all: "All",
  enquiry: "Enquiries",
  hold: "Holds",
  visit: "Visits",
  stock_alert: "Stock alerts",
};

export const LEAD_STATUSES: readonly LeadStatus[] = [
  "new",
  "contacted",
  "visit",
  "bought",
  "closed",
] as const;

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  visit: "Visit",
  bought: "Bought",
  closed: "Closed",
};

export const LEAD_TYPE_LABELS: Record<LeadType, string> = {
  enquiry: "Enquiry",
  hold: "Hold",
  visit: "Visit",
  exchange: "Exchange",
  bulk: "Bulk",
  service: "Service",
  stock_alert: "Stock alert",
};

export const ADMIN_LEADS_PAGE_SIZE = 20;

export const leadsFilterSchema = z.object({
  tab: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v): LeadTab => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw && (LEAD_TABS as readonly string[]).includes(raw)
        ? (raw as LeadTab)
        : "all";
    }),
  q: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw ? raw.trim().slice(0, 80) : "";
    }),
  status: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v): LeadStatus | "" => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw && (LEAD_STATUSES as readonly string[]).includes(raw)
        ? (raw as LeadStatus)
        : "";
    }),
  branch: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      if (!raw) return "";
      return z.string().uuid().safeParse(raw).success ? raw : "";
    }),
  date: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
    }),
  dueToday: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw === "1" || raw === "true";
    }),
  page: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      const n = raw ? Number.parseInt(raw, 10) : 1;
      return Number.isFinite(n) && n >= 1 && n <= 500 ? n : 1;
    }),
});

export type LeadsFilterParams = z.infer<typeof leadsFilterSchema>;

export const updateLeadSchema = z.object({
  id: z.string().uuid("Invalid lead ID."),
  status: z.enum(["new", "contacted", "visit", "bought", "closed"]),
  staffNote: z
    .string()
    .trim()
    .max(2000, "Note must be under 2000 characters.")
    .optional()
    .default("")
    .transform((v) => (v ? v : null)),
  followUpOn: z
    .union([
      z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format."),
      z.literal(""),
      z.null(),
      z.undefined(),
    ])
    .transform((v) => (v ? v : null)),
});

export const branchSchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Branch name is required.")
    .max(120, "Branch name is too long."),
  address: z
    .string()
    .trim()
    .min(4, "Address is required.")
    .max(400, "Address is too long."),
  phone: z
    .string()
    .trim()
    .max(40, "Phone is too long.")
    .optional()
    .default("")
    .transform((v) => (v ? v : null)),
  mapUrl: z
    .string()
    .trim()
    .max(500, "Map URL is too long.")
    .optional()
    .default("")
    .refine(
      (v) => !v || v.startsWith("https://") || v.startsWith("http://"),
      "Map URL must start with https:// or http://."
    )
    .transform((v) => (v ? v : null)),
  timings: z
    .string()
    .trim()
    .max(200, "Timings text is too long.")
    .optional()
    .default("")
    .transform((v) => (v ? v : null)),
});

export const createStaffSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name is required.")
    .max(100, "Name is too long."),
  role: z.enum(["owner", "staff"]).default("staff"),
});

/**
 * Returns today's calendar date in IST (Asia/Kolkata) as YYYY-MM-DD.
 */
export function getTodayIstDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Converts an IST YYYY-MM-DD date string into UTC ISO start/end boundaries
 * covering 00:00:00.000 to 23:59:59.999 IST.
 */
export function getIstDayBoundsUtc(dateStr: string): {
  startIso: string;
  endIso: string;
} {
  const start = new Date(`${dateStr}T00:00:00.000+05:30`);
  const end = new Date(`${dateStr}T23:59:59.999+05:30`);
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}

export interface HoldCountdownInfo {
  expired: boolean;
  label: string;
}

export function getHoldCountdown(
  holdExpiresAt: string | null,
  status: LeadStatus,
  now: Date = new Date()
): HoldCountdownInfo | null {
  if (!holdExpiresAt) return null;
  if (status === "bought" || status === "closed") {
    return { expired: false, label: "Released / closed" };
  }
  const expiresMs = new Date(holdExpiresAt).getTime();
  const diffMs = expiresMs - now.getTime();
  if (Number.isNaN(expiresMs)) return null;
  if (diffMs <= 0) {
    return { expired: true, label: "Expired" };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 1) {
    return { expired: false, label: `${hours}h ${minutes}m left` };
  }
  return { expired: false, label: `${Math.max(1, minutes)}m left` };
}

/**
 * Formats a clean tel: or wa.me link from a stored phone number.
 */
export function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

export function buildCustomerWhatsAppHref(
  phone: string,
  message?: string
): string {
  const digits = phone.replace(/\D/g, "");
  const normalized =
    digits.length === 10 ? `91${digits}` : digits;
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) before CSV quoting.
 * Prefixes cells starting with =, +, -, @, tab, or carriage return with a single quote.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const trimmedStart = raw.replace(/^[\s]+/, "");
  const needsPrefix =
    raw.length > 0 &&
    (/^[=+\-@\t\r]/.test(raw) || /^[=+\-@]/.test(trimmedStart));
  const safe = needsPrefix ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsvDocument(
  headers: string[],
  rows: Array<Array<unknown>>
): string {
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(","));
  }
  return lines.join("\r\n");
}
