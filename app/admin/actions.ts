"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { sanitizeAdminNextPath } from "@/lib/auth/roles";

export interface LoginActionState {
  error: string | null;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
}

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(1, "Enter your password.")
    .min(6, "Password must be at least 6 characters."),
  next: z.string().optional(),
});

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase environment variables are missing. Add them to .env.local and restart the server.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    return {
      error: "Check the highlighted fields and try again.",
      fieldErrors: {
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      },
    };
  }

  const supabase = await createClient();
  const { data: authData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

  if (signInError || !authData.user) {
    return {
      error: "Invalid email or password.",
    };
  }

  // Refuse any authenticated user without an active row in `profiles`.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, is_disabled")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return {
      error: profileError
        ? "Could not verify your staff profile. Please try again."
        : "This account does not have admin access. Contact the store owner.",
    };
  }

  if (profile.is_disabled) {
    await supabase.auth.signOut();
    return {
      error: "This staff account has been disabled. Contact the store owner.",
    };
  }

  const destination = sanitizeAdminNextPath(parsed.data.next);
  redirect(destination);
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login?status=signed_out");
}
