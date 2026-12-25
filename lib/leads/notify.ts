import "server-only";

import { siteConfig } from "@/lib/site-config";
import type { LeadType } from "@/types/database";

export interface LeadEmailPayload {
  id: string;
  reference: string;
  type: LeadType;
  name: string;
  phone: string;
  laptopLabel?: string | null;
  branchName?: string | null;
  budget?: string | null;
  message?: string | null;
  visitAtIso?: string | null;
  holdExpiresAtIso?: string | null;
}

/**
 * Sends a plain-text alert email via Resend REST API to `siteConfig.email`.
 * Runs strictly when RESEND_API_KEY is configured.
 * Swallows all errors so a failed email NEVER fails the lead submission.
 */
export async function sendLeadEmailAlert(
  payload: LeadEmailPayload
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return false;
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Store Alerts <onboarding@resend.dev>";

  const subjectPrefix: Record<LeadType, string> = {
    enquiry: "New Enquiry",
    hold: "New 24h Hold",
    visit: "New Visit Booking",
    stock_alert: "New Stock Alert",
    exchange: "New Exchange Request",
    bulk: "New Bulk Enquiry",
    service: "New Service Request",
  };

  const lines = [
    `Reference: ${payload.reference}`,
    `Type: ${payload.type}`,
    `Name: ${payload.name}`,
    `Phone: ${payload.phone}`,
    payload.laptopLabel ? `Laptop: ${payload.laptopLabel}` : null,
    payload.branchName ? `Branch: ${payload.branchName}` : null,
    payload.budget ? `Budget: ${payload.budget}` : null,
    payload.visitAtIso
      ? `Visit (IST): ${new Date(payload.visitAtIso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`
      : null,
    payload.holdExpiresAtIso
      ? `Hold expires (IST): ${new Date(payload.holdExpiresAtIso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`
      : null,
    payload.message ? `Message:\n${payload.message}` : null,
  ].filter(Boolean);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [siteConfig.email],
        subject: `${subjectPrefix[payload.type]} (${payload.reference}) — ${payload.name}`,
        text: lines.join("\n"),
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);
    return response.ok;
  } catch {
    return false;
  }
}
