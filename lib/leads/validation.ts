import { z } from "zod";
import { siteConfig } from "@/lib/site-config";

/**
 * Normalizes an Indian mobile number (with or without +91, 91, or leading 0)
 * into strict E.164 format: +91XXXXXXXXXX.
 * Returns null if the number is not a valid 10-digit Indian mobile.
 */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, "");
  let core = digits;

  if (core.startsWith("+91")) {
    core = core.slice(3);
  } else if (core.startsWith("91") && core.length === 12) {
    core = core.slice(2);
  } else if (core.startsWith("0") && core.length === 11) {
    core = core.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(core)) {
    return null;
  }

  return `+91${core}`;
}

export const indianPhoneSchema = z
  .string()
  .trim()
  .min(1, "Enter your 10-digit mobile number.")
  .transform((val, ctx) => {
    const normalized = normalizeIndianPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid 10-digit Indian mobile number (with or without +91).",
      });
      return z.NEVER;
    }
    return normalized;
  });

const nameSchema = z
  .string()
  .trim()
  .min(2, "Enter your full name.")
  .max(100, "Name is too long.");

const optionalUuidSchema = z
  .union([z.string().trim().uuid(), z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));

const requiredUuidSchema = z
  .string()
  .trim()
  .uuid("Please select a valid option.");

const consentSchema = z
  .unknown()
  .refine((v) => v === "on" || v === "true" || v === true, {
    message: "Please tick the consent box so we can contact you.",
  })
  .transform(() => true as const);

const honeypotSchema = z.string().optional().default("");

export const enquirySchema = z.object({
  name: nameSchema,
  phone: indianPhoneSchema,
  budget: z
    .string()
    .trim()
    .max(60, "Keep budget text short.")
    .optional()
    .default(""),
  message: z
    .string()
    .trim()
    .min(5, "Please share a short message about what you need.")
    .max(1000, "Message must be under 1000 characters."),
  laptopId: optionalUuidSchema,
  consent: consentSchema,
  website: honeypotSchema,
});

export const holdSchema = z.object({
  name: nameSchema,
  phone: indianPhoneSchema,
  laptopId: requiredUuidSchema,
  branchId: requiredUuidSchema,
  consent: consentSchema,
  website: honeypotSchema,
});

export const visitSchema = z.object({
  name: nameSchema,
  phone: indianPhoneSchema,
  branchId: requiredUuidSchema,
  laptopId: optionalUuidSchema,
  visitDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid visit date."),
  visitTime: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Choose a valid visit time."),
  consent: consentSchema,
  website: honeypotSchema,
});

export const stockAlertSchema = z.object({
  name: nameSchema,
  phone: indianPhoneSchema,
  laptopId: requiredUuidSchema,
  consent: consentSchema,
  website: honeypotSchema,
});

function formatMinutesLabel(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${period}`;
}

export interface VisitTimeValidationResult {
  valid: true;
  isoString: string;
}

export interface VisitTimeValidationError {
  valid: false;
  message: string;
}

/**
 * Validates a visit date (`YYYY-MM-DD`) and time (`HH:MM`) interpreted strictly
 * in India Standard Time (Asia/Kolkata, UTC+05:30).
 * Ensures the slot is in the future and inside store hours from `siteConfig`.
 */
export function validateIstVisitDateTime(
  visitDate: string,
  visitTime: string,
  now: Date = new Date()
): VisitTimeValidationResult | VisitTimeValidationError {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate) || !/^\d{2}:\d{2}$/.test(visitTime)) {
    return { valid: false, message: "Choose a valid date and time." };
  }

  const [year, month, day] = visitDate.split("-").map(Number);
  const [hour, minute] = visitTime.split(":").map(Number);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return { valid: false, message: "Choose a valid date and time." };
  }

  // Construct timestamp explicitly in IST (+05:30)
  const istIso = `${visitDate}T${visitTime}:00+05:30`;
  const visitUtc = new Date(istIso);
  if (Number.isNaN(visitUtc.getTime())) {
    return { valid: false, message: "Choose a valid date and time." };
  }

  // Ensure calendar date didn't overflow (e.g., 2026-02-31)
  const checkUtc = new Date(Date.UTC(year, month - 1, day));
  if (
    checkUtc.getUTCFullYear() !== year ||
    checkUtc.getUTCMonth() !== month - 1 ||
    checkUtc.getUTCDate() !== day
  ) {
    return { valid: false, message: "Choose a valid calendar date." };
  }

  // Must be strictly in the future
  if (visitUtc.getTime() <= now.getTime()) {
    return {
      valid: false,
      message: "Choose a future date and time (India time).",
    };
  }

  // Check store hours by IST weekday
  const dayOfWeek = checkUtc.getUTCDay() as keyof typeof siteConfig.hoursByDay;
  const window = siteConfig.hoursByDay[dayOfWeek];
  const minutes = hour * 60 + minute;

  if (minutes < window.openMinutes || minutes > window.closeMinutes) {
    const dayLabel = dayOfWeek === 0 ? "Sunday" : "Mon–Sat";
    return {
      valid: false,
      message: `Choose a time within ${dayLabel} store hours (${formatMinutesLabel(window.openMinutes)} – ${formatMinutesLabel(window.closeMinutes)} IST).`,
    };
  }

  return {
    valid: true,
    isoString: visitUtc.toISOString(),
  };
}

/**
 * Generates a short human-readable reference number from a lead UUID.
 */
export function formatLeadReference(id: string): string {
  const clean = id.replace(/-/g, "").toUpperCase();
  return `REF-${clean.slice(0, 6)}`;
}

/**
 * Single seam for future phone OTP verification.
 * Currently returns verified=true (no OTP required yet).
 */
export async function verifyPhoneForLead(
  _phone: string,
  _otpCode?: string
): Promise<{ verified: boolean; reason?: string }> {
  void _phone;
  void _otpCode;
  return { verified: true };
}
