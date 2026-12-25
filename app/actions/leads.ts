"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendLeadEmailAlert } from "@/lib/leads/notify";
import {
  enquirySchema,
  formatLeadReference,
  holdSchema,
  stockAlertSchema,
  validateIstVisitDateTime,
  verifyPhoneForLead,
  visitSchema,
} from "@/lib/leads/validation";

const MAX_SUBMISSIONS_PER_HOUR = 5;
const ONE_HOUR_MS = 60 * 60 * 1000;
const FIFTEEN_MIN_MS = 15 * 60 * 1000;

export interface LeadActionState {
  status: "idle" | "success" | "error";
  error: string | null;
  fieldErrors?: Record<string, string | undefined>;
  reference?: string;
  summary?: string;
  whatsappMessage?: string;
  values?: Record<string, string>;
}

function getString(formData: FormData, key: string): string {
  const val = formData.get(key);
  return typeof val === "string" ? val : "";
}

function readValues(formData: FormData, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of keys) {
    out[key] = getString(formData, key);
  }
  return out;
}

function mapZodFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !out[field]) {
      out[field] = issue.message;
    }
  }
  return out;
}

function getSafeAdminClient() {
  try {
    return { client: createAdminClient(), error: null as string | null };
  } catch {
    return {
      client: null,
      error:
        "Submissions are temporarily unavailable because the server database key is not configured.",
    };
  }
}

async function checkHourlyRateLimit(
  admin: ReturnType<typeof createAdminClient>,
  phone: string
): Promise<boolean> {
  const sinceIso = new Date(Date.now() - ONE_HOUR_MS).toISOString();
  const { count, error } = await admin
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("phone", phone)
    .gte("created_at", sinceIso);

  if (error) {
    throw new Error("RATE_LIMIT_CHECK_FAILED");
  }

  return (count ?? 0) < MAX_SUBMISSIONS_PER_HOUR;
}

async function lookupLaptopLabel(
  admin: ReturnType<typeof createAdminClient>,
  laptopId: string | null
): Promise<{ exists: boolean; label: string | null }> {
  if (!laptopId) return { exists: true, label: null };
  const { data, error } = await admin
    .from("laptops")
    .select("brand, model, is_published")
    .eq("id", laptopId)
    .maybeSingle();

  if (error || !data || !data.is_published) {
    return { exists: false, label: null };
  }

  return { exists: true, label: `${data.brand} ${data.model}` };
}

async function lookupBranchName(
  admin: ReturnType<typeof createAdminClient>,
  branchId: string
): Promise<string | null> {
  const { data, error } = await admin
    .from("branches")
    .select("name")
    .eq("id", branchId)
    .maybeSingle();

  if (error || !data) return null;
  return data.name;
}

function isHoneypotTriggered(formData: FormData): boolean {
  return getString(formData, "website").trim().length > 0;
}

/**
 * 1. Enquiry form submission (laptop-specific or general store enquiry).
 */
export async function submitEnquiryAction(
  _prevState: LeadActionState,
  formData: FormData
): Promise<LeadActionState> {
  const values = readValues(formData, [
    "name",
    "phone",
    "budget",
    "message",
    "laptopId",
    "consent",
  ]);

  if (isHoneypotTriggered(formData)) {
    return {
      status: "error",
      error: "Submission could not be processed. Please try again.",
      values,
    };
  }

  const parsed = enquirySchema.safeParse({
    name: values.name,
    phone: values.phone,
    budget: values.budget,
    message: values.message,
    laptopId: values.laptopId || undefined,
    consent: formData.get("consent"),
    website: getString(formData, "website"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the highlighted fields and try again.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
      values,
    };
  }

  const otpCheck = await verifyPhoneForLead(parsed.data.phone);
  if (!otpCheck.verified) {
    return {
      status: "error",
      error: otpCheck.reason ?? "Mobile verification failed.",
      values,
    };
  }

  const { client: admin, error: clientError } = getSafeAdminClient();
  if (!admin) {
    return { status: "error", error: clientError, values };
  }

  try {
    const allowed = await checkHourlyRateLimit(admin, parsed.data.phone);
    if (!allowed) {
      return {
        status: "error",
        error:
          "You have reached the limit of 5 requests per hour for this mobile number. Please call or WhatsApp us directly.",
        values,
      };
    }

    const laptopInfo = await lookupLaptopLabel(admin, parsed.data.laptopId);
    if (!laptopInfo.exists) {
      return {
        status: "error",
        error: "Selected laptop is no longer available.",
        values,
      };
    }

    // Duplicate check: same phone + laptop + message within 15 minutes
    const dupSinceIso = new Date(Date.now() - FIFTEEN_MIN_MS).toISOString();
    let dupQuery = admin
      .from("leads")
      .select("id")
      .eq("type", "enquiry")
      .eq("phone", parsed.data.phone)
      .ilike("message", parsed.data.message)
      .gte("created_at", dupSinceIso)
      .limit(1);

    if (parsed.data.laptopId) {
      dupQuery = dupQuery.eq("laptop_id", parsed.data.laptopId);
    } else {
      dupQuery = dupQuery.is("laptop_id", null);
    }

    const { data: existing } = await dupQuery.maybeSingle();
    if (existing) {
      return {
        status: "error",
        error:
          "We already received this same enquiry recently. Our team will contact you soon.",
        values,
      };
    }

    // Hardcode type = 'enquiry' and status = 'new' on server.
    const { data: inserted, error: insertError } = await admin
      .from("leads")
      .insert({
        type: "enquiry",
        status: "new",
        name: parsed.data.name,
        phone: parsed.data.phone,
        laptop_id: parsed.data.laptopId,
        budget: parsed.data.budget || null,
        message: parsed.data.message,
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      return {
        status: "error",
        error: "Could not save your enquiry right now. Please try again.",
        values,
      };
    }

    const reference = formatLeadReference(inserted.id);

    await sendLeadEmailAlert({
      id: inserted.id,
      reference,
      type: "enquiry",
      name: parsed.data.name,
      phone: parsed.data.phone,
      laptopLabel: laptopInfo.label,
      budget: parsed.data.budget || null,
      message: parsed.data.message,
    });

    const laptopText = laptopInfo.label ? ` about ${laptopInfo.label}` : "";
    return {
      status: "success",
      error: null,
      reference,
      summary: `Your enquiry${laptopText} has been received. We will contact you on ${parsed.data.phone}.`,
      whatsappMessage: `Hi, I just sent an enquiry (${reference})${laptopText}. Name: ${parsed.data.name}.`,
    };
  } catch {
    return {
      status: "error",
      error: "Something went wrong while submitting your enquiry. Please try again.",
      values,
    };
  }
}

/**
 * 2. Hold at store (24-hour atomic hold via `create_hold` RPC).
 */
export async function submitHoldAction(
  _prevState: LeadActionState,
  formData: FormData
): Promise<LeadActionState> {
  const values = readValues(formData, [
    "name",
    "phone",
    "laptopId",
    "branchId",
    "consent",
  ]);

  if (isHoneypotTriggered(formData)) {
    return {
      status: "error",
      error: "Submission could not be processed. Please try again.",
      values,
    };
  }

  const parsed = holdSchema.safeParse({
    name: values.name,
    phone: values.phone,
    laptopId: values.laptopId,
    branchId: values.branchId,
    consent: formData.get("consent"),
    website: getString(formData, "website"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the highlighted fields and try again.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
      values,
    };
  }

  const otpCheck = await verifyPhoneForLead(parsed.data.phone);
  if (!otpCheck.verified) {
    return {
      status: "error",
      error: otpCheck.reason ?? "Mobile verification failed.",
      values,
    };
  }

  const { client: admin, error: clientError } = getSafeAdminClient();
  if (!admin) {
    return { status: "error", error: clientError, values };
  }

  try {
    const allowed = await checkHourlyRateLimit(admin, parsed.data.phone);
    if (!allowed) {
      return {
        status: "error",
        error:
          "You have reached the limit of 5 requests per hour for this mobile number. Please call or WhatsApp us directly.",
        values,
      };
    }

    const [laptopInfo, branchName] = await Promise.all([
      lookupLaptopLabel(admin, parsed.data.laptopId),
      lookupBranchName(admin, parsed.data.branchId),
    ]);

    if (!laptopInfo.exists || !branchName) {
      return {
        status: "error",
        error: "Selected laptop or branch is not available.",
        values,
      };
    }

    const { data: holdId, error: rpcError } = await admin.rpc("create_hold", {
      p_name: parsed.data.name,
      p_phone: parsed.data.phone,
      p_laptop: parsed.data.laptopId,
      p_branch: parsed.data.branchId,
    });

    if (rpcError || !holdId) {
      const msg = rpcError?.message ?? "";
      if (msg.includes("NOT_AVAILABLE")) {
        return {
          status: "error",
          error:
            "All units at this branch are currently sold out or already on hold. Try another branch or ask us on WhatsApp.",
          values,
        };
      }
      if (msg.includes("ALREADY_HELD")) {
        return {
          status: "error",
          error:
            "You already have an active 24-hour hold for this laptop with this mobile number.",
          values,
        };
      }
      return {
        status: "error",
        error: "Could not create your hold right now. Please try again.",
        values,
      };
    }

    const reference = formatLeadReference(holdId);
    const expiresAtIso = new Date(Date.now() + 24 * ONE_HOUR_MS).toISOString();

    await sendLeadEmailAlert({
      id: holdId,
      reference,
      type: "hold",
      name: parsed.data.name,
      phone: parsed.data.phone,
      laptopLabel: laptopInfo.label,
      branchName,
      holdExpiresAtIso: expiresAtIso,
    });

    return {
      status: "success",
      error: null,
      reference,
      summary: `${laptopInfo.label ?? "This laptop"} is held for 24 hours at ${branchName}. No payment is needed; the hold expires automatically.`,
      whatsappMessage: `Hi, I placed a 24-hour hold (${reference}) for ${laptopInfo.label ?? "a laptop"} at ${branchName}. Name: ${parsed.data.name}.`,
    };
  } catch {
    return {
      status: "error",
      error: "Something went wrong while placing the hold. Please try again.",
      values,
    };
  }
}

/**
 * 3. Visit booking (future date & time in IST, within store hours).
 */
export async function submitVisitAction(
  _prevState: LeadActionState,
  formData: FormData
): Promise<LeadActionState> {
  const values = readValues(formData, [
    "name",
    "phone",
    "branchId",
    "laptopId",
    "visitDate",
    "visitTime",
    "consent",
  ]);

  if (isHoneypotTriggered(formData)) {
    return {
      status: "error",
      error: "Submission could not be processed. Please try again.",
      values,
    };
  }

  const parsed = visitSchema.safeParse({
    name: values.name,
    phone: values.phone,
    branchId: values.branchId,
    laptopId: values.laptopId || undefined,
    visitDate: values.visitDate,
    visitTime: values.visitTime,
    consent: formData.get("consent"),
    website: getString(formData, "website"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the highlighted fields and try again.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
      values,
    };
  }

  const timeCheck = validateIstVisitDateTime(
    parsed.data.visitDate,
    parsed.data.visitTime
  );
  if (!timeCheck.valid) {
    return {
      status: "error",
      error: timeCheck.message,
      fieldErrors: { visitTime: timeCheck.message },
      values,
    };
  }

  const otpCheck = await verifyPhoneForLead(parsed.data.phone);
  if (!otpCheck.verified) {
    return {
      status: "error",
      error: otpCheck.reason ?? "Mobile verification failed.",
      values,
    };
  }

  const { client: admin, error: clientError } = getSafeAdminClient();
  if (!admin) {
    return { status: "error", error: clientError, values };
  }

  try {
    const allowed = await checkHourlyRateLimit(admin, parsed.data.phone);
    if (!allowed) {
      return {
        status: "error",
        error:
          "You have reached the limit of 5 requests per hour for this mobile number. Please call or WhatsApp us directly.",
        values,
      };
    }

    const [laptopInfo, branchName] = await Promise.all([
      lookupLaptopLabel(admin, parsed.data.laptopId),
      lookupBranchName(admin, parsed.data.branchId),
    ]);

    if (!laptopInfo.exists || !branchName) {
      return {
        status: "error",
        error: "Selected laptop or branch is not available.",
        values,
      };
    }

    // Duplicate check: active visit booking for same phone, branch, and timestamp
    const { data: existing } = await admin
      .from("leads")
      .select("id")
      .eq("type", "visit")
      .eq("phone", parsed.data.phone)
      .eq("branch_id", parsed.data.branchId)
      .eq("visit_at", timeCheck.isoString)
      .in("status", ["new", "contacted", "visit"])
      .maybeSingle();

    if (existing) {
      return {
        status: "error",
        error:
          "You already booked a visit for this exact date and time at this branch.",
        values,
      };
    }

    // Hardcode type = 'visit' and status = 'new' on server.
    const { data: inserted, error: insertError } = await admin
      .from("leads")
      .insert({
        type: "visit",
        status: "new",
        name: parsed.data.name,
        phone: parsed.data.phone,
        laptop_id: parsed.data.laptopId,
        branch_id: parsed.data.branchId,
        visit_at: timeCheck.isoString,
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      return {
        status: "error",
        error: "Could not save your visit booking right now. Please try again.",
        values,
      };
    }

    const reference = formatLeadReference(inserted.id);
    const formattedIst = new Date(timeCheck.isoString).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });

    await sendLeadEmailAlert({
      id: inserted.id,
      reference,
      type: "visit",
      name: parsed.data.name,
      phone: parsed.data.phone,
      laptopLabel: laptopInfo.label,
      branchName,
      visitAtIso: timeCheck.isoString,
    });

    const laptopText = laptopInfo.label ? ` to see ${laptopInfo.label}` : "";
    return {
      status: "success",
      error: null,
      reference,
      summary: `Visit booked at ${branchName} for ${formattedIst} IST${laptopText}.`,
      whatsappMessage: `Hi, I booked a store visit (${reference}) at ${branchName} for ${formattedIst} IST${laptopText}. Name: ${parsed.data.name}.`,
    };
  } catch {
    return {
      status: "error",
      error: "Something went wrong while booking your visit. Please try again.",
      values,
    };
  }
}

/**
 * 4. Notify me (out of stock / coming soon) — saved with type = 'stock_alert'.
 */
export async function submitStockAlertAction(
  _prevState: LeadActionState,
  formData: FormData
): Promise<LeadActionState> {
  const values = readValues(formData, ["name", "phone", "laptopId", "consent"]);

  if (isHoneypotTriggered(formData)) {
    return {
      status: "error",
      error: "Submission could not be processed. Please try again.",
      values,
    };
  }

  const parsed = stockAlertSchema.safeParse({
    name: values.name,
    phone: values.phone,
    laptopId: values.laptopId,
    consent: formData.get("consent"),
    website: getString(formData, "website"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the highlighted fields and try again.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
      values,
    };
  }

  const otpCheck = await verifyPhoneForLead(parsed.data.phone);
  if (!otpCheck.verified) {
    return {
      status: "error",
      error: otpCheck.reason ?? "Mobile verification failed.",
      values,
    };
  }

  const { client: admin, error: clientError } = getSafeAdminClient();
  if (!admin) {
    return { status: "error", error: clientError, values };
  }

  try {
    const allowed = await checkHourlyRateLimit(admin, parsed.data.phone);
    if (!allowed) {
      return {
        status: "error",
        error:
          "You have reached the limit of 5 requests per hour for this mobile number. Please call or WhatsApp us directly.",
        values,
      };
    }

    const laptopInfo = await lookupLaptopLabel(admin, parsed.data.laptopId);
    if (!laptopInfo.exists) {
      return {
        status: "error",
        error: "Selected laptop was not found.",
        values,
      };
    }

    // Duplicate check: active stock alert for same phone + laptop
    const { data: existing } = await admin
      .from("leads")
      .select("id")
      .eq("type", "stock_alert")
      .eq("phone", parsed.data.phone)
      .eq("laptop_id", parsed.data.laptopId)
      .in("status", ["new", "contacted", "visit"])
      .maybeSingle();

    if (existing) {
      return {
        status: "error",
        error:
          "You are already on the notify list for this laptop with this mobile number.",
        values,
      };
    }

    // Hardcode type = 'stock_alert' and status = 'new' on server.
    const { data: inserted, error: insertError } = await admin
      .from("leads")
      .insert({
        type: "stock_alert",
        status: "new",
        name: parsed.data.name,
        phone: parsed.data.phone,
        laptop_id: parsed.data.laptopId,
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      return {
        status: "error",
        error: "Could not save your alert request right now. Please try again.",
        values,
      };
    }

    const reference = formatLeadReference(inserted.id);

    await sendLeadEmailAlert({
      id: inserted.id,
      reference,
      type: "stock_alert",
      name: parsed.data.name,
      phone: parsed.data.phone,
      laptopLabel: laptopInfo.label,
    });

    return {
      status: "success",
      error: null,
      reference,
      summary: `We will notify you on ${parsed.data.phone} when ${laptopInfo.label ?? "this laptop"} arrives in store.`,
      whatsappMessage: `Hi, I requested a stock alert (${reference}) for ${laptopInfo.label ?? "a laptop"}. Name: ${parsed.data.name}.`,
    };
  } catch {
    return {
      status: "error",
      error: "Something went wrong while saving your alert. Please try again.",
      values,
    };
  }
}
