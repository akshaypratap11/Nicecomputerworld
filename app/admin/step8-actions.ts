"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth/guards";
import {
  branchSchema,
  createStaffSchema,
  updateLeadSchema,
} from "@/lib/admin/step8-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid identifier.");

export interface Step8ActionResult<T = undefined> {
  ok: boolean;
  error: string | null;
  fieldErrors?: Record<string, string | undefined>;
  data?: T;
}

function mapIssues(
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

/* -------------------------------------------------------------------------- */
/* STAFF & OWNER: Leads management                                            */
/* -------------------------------------------------------------------------- */

export async function updateLeadAction(
  rawInput: unknown
): Promise<Step8ActionResult> {
  await requireAdminPermission("leads");

  const parsed = updateLeadSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid lead update.",
      fieldErrors: mapIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("leads")
    .update({
      status: parsed.data.status,
      staff_note: parsed.data.staffNote,
      follow_up_on: parsed.data.followUpOn,
    })
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, error: "Could not save lead update." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath("/admin/customers");
  return { ok: true, error: null };
}

export async function releaseHoldAction(
  leadId: string
): Promise<Step8ActionResult> {
  await requireAdminPermission("leads");

  if (!uuidSchema.safeParse(leadId).success) {
    return { ok: false, error: "Invalid lead ID." };
  }

  const supabase = await createClient();
  const { data: lead } = await supabase
    .from("leads")
    .select("id, type, staff_note")
    .eq("id", leadId)
    .maybeSingle();

  if (!lead || lead.type !== "hold") {
    return { ok: false, error: "Hold record not found." };
  }

  const releaseNote = `Hold released manually on ${new Date().toISOString().slice(0, 10)}.`;
  const nextNote = lead.staff_note
    ? `${lead.staff_note}\n${releaseNote}`
    : releaseNote;

  const { error } = await supabase
    .from("leads")
    .update({
      status: "closed",
      hold_expires_at: new Date().toISOString(),
      staff_note: nextNote,
    })
    .eq("id", leadId);

  if (error) {
    return { ok: false, error: "Could not release hold." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  revalidatePath("/admin/customers");
  return { ok: true, error: null };
}

/* -------------------------------------------------------------------------- */
/* OWNER ONLY: Branches & timings                                             */
/* -------------------------------------------------------------------------- */

export async function saveBranchAction(
  rawInput: unknown
): Promise<Step8ActionResult<{ id: string }>> {
  await requireAdminPermission("branches");

  const parsed = branchSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted branch fields.",
      fieldErrors: mapIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const payload = {
    name: parsed.data.name,
    address: parsed.data.address,
    phone: parsed.data.phone,
    map_url: parsed.data.mapUrl,
    timings: parsed.data.timings,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("branches")
      .update(payload)
      .eq("id", parsed.data.id);

    if (error) {
      return { ok: false, error: "Could not update branch." };
    }

    revalidatePath("/", "layout");
    revalidatePath("/visit");
    revalidatePath("/admin/branches");
    return { ok: true, error: null, data: { id: parsed.data.id } };
  }

  const { data, error } = await supabase
    .from("branches")
    .insert(payload)
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: "Could not create branch." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/visit");
  revalidatePath("/admin/branches");
  return { ok: true, error: null, data: { id: data.id } };
}

export async function deleteBranchAction(
  branchId: string
): Promise<Step8ActionResult> {
  await requireAdminPermission("branches");

  if (!uuidSchema.safeParse(branchId).success) {
    return { ok: false, error: "Invalid branch ID." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("branches").delete().eq("id", branchId);
  if (error) {
    return { ok: false, error: "Could not delete branch (it may have stock or leads linked)." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/visit");
  revalidatePath("/admin/branches");
  return { ok: true, error: null };
}

/* -------------------------------------------------------------------------- */
/* OWNER ONLY: Reviews moderation                                             */
/* -------------------------------------------------------------------------- */

export async function setReviewApprovedAction(
  reviewId: string,
  approved: boolean
): Promise<Step8ActionResult> {
  await requireAdminPermission("reviews");

  if (!uuidSchema.safeParse(reviewId).success) {
    return { ok: false, error: "Invalid review ID." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("reviews")
    .update({ is_approved: approved })
    .eq("id", reviewId);

  if (error) {
    return { ok: false, error: "Could not update review status." };
  }

  revalidatePath("/laptops");
  revalidatePath("/admin/reviews");
  return { ok: true, error: null };
}

/* -------------------------------------------------------------------------- */
/* OWNER ONLY: Staff accounts (service role key strictly server-side)         */
/* -------------------------------------------------------------------------- */

export async function createStaffAccountAction(
  rawInput: unknown
): Promise<Step8ActionResult<{ id: string }>> {
  await requireAdminPermission("profiles");

  const parsed = createStaffSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted staff account fields.",
      fieldErrors: mapIssues(parsed.error.issues),
    };
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is missing in server configuration.",
    };
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
    });

  if (createError || !created.user) {
    return {
      ok: false,
      error: createError?.message || "Could not create user account.",
    };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    full_name: parsed.data.fullName,
    role: parsed.data.role,
    is_disabled: false,
  });

  if (profileError) {
    // Roll back auth user so no orphan account remains without a profile row.
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: "Could not create profile row for user." };
  }

  revalidatePath("/admin/profiles");
  return { ok: true, error: null, data: { id: created.user.id } };
}

export async function setStaffDisabledAction(
  targetUserId: string,
  disabled: boolean
): Promise<Step8ActionResult> {
  const { user: currentUser } = await requireAdminPermission("profiles");

  if (!uuidSchema.safeParse(targetUserId).success) {
    return { ok: false, error: "Invalid user ID." };
  }

  if (targetUserId === currentUser.id && disabled) {
    return {
      ok: false,
      error: "You cannot disable your own owner account.",
    };
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is missing in server configuration.",
    };
  }

  const { error: profileError } = await admin
    .from("profiles")
    .update({ is_disabled: disabled })
    .eq("id", targetUserId);

  if (profileError) {
    return { ok: false, error: "Could not update staff status." };
  }

  await admin.auth.admin.updateUserById(targetUserId, {
    ban_duration: disabled ? "876000h" : "none",
  });

  revalidatePath("/admin/profiles");
  return { ok: true, error: null };
}

export async function removeStaffAccountAction(
  targetUserId: string
): Promise<Step8ActionResult> {
  const { user: currentUser } = await requireAdminPermission("profiles");

  if (!uuidSchema.safeParse(targetUserId).success) {
    return { ok: false, error: "Invalid user ID." };
  }

  // Owners cannot remove themselves.
  if (targetUserId === currentUser.id) {
    return {
      ok: false,
      error: "You cannot remove your own owner account.",
    };
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is missing in server configuration.",
    };
  }

  const { error: deleteProfileError } = await admin
    .from("profiles")
    .delete()
    .eq("id", targetUserId);

  if (deleteProfileError) {
    return { ok: false, error: "Could not remove staff profile." };
  }

  await admin.auth.admin.deleteUser(targetUserId);

  revalidatePath("/admin/profiles");
  return { ok: true, error: null };
}
