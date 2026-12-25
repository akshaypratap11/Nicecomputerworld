import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { getAdminSession } from "@/lib/auth/guards";
import { sanitizeAdminNextPath } from "@/lib/auth/roles";
import { LogoutButton } from "@/app/admin/(protected)/logout-button";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Admin Sign In",
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    error?: string;
    status?: string;
  }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeAdminNextPath(params.next);
  const session = await getAdminSession();

  // Already signed in with a valid profile row -> send straight to admin.
  if (session.status === "authenticated") {
    redirect(nextPath);
  }

  const isUnconfigured =
    session.status === "unconfigured" || params.error === "config";
  const isNoProfile =
    session.status === "no_profile" || params.error === "unauthorized";
  const isSignedOut = params.status === "signed_out";

  return (
    <div className="w-full max-w-md">
      <Card>
        <CardHeader className="p-6 pb-0 sm:p-8 sm:pb-0">
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            Staff &amp; Owner Access
          </p>
          <CardTitle className="mt-1 text-2xl">Sign in to Admin</CardTitle>
          <CardDescription>
            Authorised accounts only. There is no public sign up.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5 p-6 sm:p-8">
          {isUnconfigured ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#EED9AE] bg-[#FDF6E7] px-3.5 py-3 text-sm text-[#854D0E]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Supabase is not configured yet. Copy{" "}
                <code className="font-mono text-xs">.env.example</code> to{" "}
                <code className="font-mono text-xs">.env.local</code>, add your
                project keys, and restart the server.
              </span>
            </div>
          ) : null}

          {isNoProfile ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-[#F3C6C6] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#991B1B]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {session.status === "no_profile"
                    ? `Signed in as ${session.user.email ?? "this account"}, but no row exists in profiles. Access is refused.`
                    : "This account does not have admin access. Contact the store owner."}
                </span>
              </div>
              {session.status === "no_profile" ? (
                <div>
                  <LogoutButton variant="outline" size="sm" label="Sign out" />
                </div>
              ) : null}
            </div>
          ) : null}

          {isSignedOut && !isUnconfigured && !isNoProfile ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#C7DDD6] bg-[#EAF3F0] px-3.5 py-3 text-sm text-accent"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>You have been signed out.</span>
            </div>
          ) : null}

          {session.status === "error" ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#F3C6C6] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#991B1B]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{session.message}</span>
            </div>
          ) : null}

          <LoginForm nextPath={nextPath} disabled={isUnconfigured} />
        </CardContent>
      </Card>
    </div>
  );
}
