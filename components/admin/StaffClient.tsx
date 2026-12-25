"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  useToast,
} from "@/components/ui";
import {
  createStaffAccountAction,
  removeStaffAccountAction,
  setStaffDisabledAction,
} from "@/app/admin/step8-actions";
import type { AdminStaffItem } from "@/lib/data/admin-step8";
import type { UserRole } from "@/types/database";

export interface StaffClientProps {
  staff: AdminStaffItem[];
  currentUserId: string;
  error: string | null;
}

export function StaffClient({ staff, currentUserId, error }: StaffClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [role, setRole] = React.useState<UserRole>("staff");
  const [creating, setCreating] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const res = await createStaffAccountAction({
      fullName,
      email,
      password,
      role,
    });
    setCreating(false);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not create account",
        description: res.error ?? "Please check the fields.",
      });
      return;
    }

    setFullName("");
    setEmail("");
    setPassword("");
    setRole("staff");
    toast({ variant: "accent", title: "Account created" });
    router.refresh();
  };

  const handleToggleDisable = async (item: AdminStaffItem) => {
    setBusyId(item.id);
    const res = await setStaffDisabledAction(item.id, !item.isDisabled);
    setBusyId(null);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not update account",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    toast({
      variant: "accent",
      title: !item.isDisabled ? "Account disabled" : "Account re-enabled",
    });
    router.refresh();
  };

  const handleRemove = async (item: AdminStaffItem) => {
    if (
      !window.confirm(
        `Permanently remove ${item.fullName || item.email} from admin access?`
      )
    ) {
      return;
    }
    setBusyId(item.id);
    const res = await removeStaffAccountAction(item.id);
    setBusyId(null);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not remove account",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    toast({ variant: "default", title: "Staff account removed" });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Staff accounts
        </h1>
        <p className="mt-1 text-sm text-muted">
          Create, disable, or remove staff and owner accounts. Owners cannot
          remove themselves.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : null}

      <Card>
        <CardHeader className="p-5 pb-0">
          <CardTitle className="text-lg">Existing accounts</CardTitle>
        </CardHeader>
        <CardContent className="p-0 pt-4">
          {staff.length === 0 ? (
            <p className="p-6 text-sm text-muted">No accounts loaded.</p>
          ) : (
            <ul className="divide-y divide-line">
              {staff.map((item) => {
                const isSelf = item.id === currentUserId;
                const isBusy = busyId === item.id;
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink">
                          {item.fullName || item.email}
                        </span>
                        <Badge
                          variant={item.role === "owner" ? "accent" : "outline"}
                          size="sm"
                        >
                          {item.role === "owner" ? "Owner" : "Staff"}
                        </Badge>
                        {item.isDisabled ? (
                          <Badge variant="danger" size="sm" dot>
                            Disabled
                          </Badge>
                        ) : null}
                        {isSelf ? (
                          <Badge variant="neutral" size="sm">
                            You
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">{item.email}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isSelf ? (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            loading={isBusy}
                            leftIcon={
                              item.isDisabled ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : (
                                <Ban className="h-3.5 w-3.5" />
                              )
                            }
                            onClick={() => void handleToggleDisable(item)}
                          >
                            {item.isDisabled ? "Enable" : "Disable"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            className="text-[#991B1B] hover:bg-[#FDECEC]"
                            onClick={() => void handleRemove(item)}
                            aria-label={`Remove ${item.email}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </>
                      ) : (
                        <span className="text-xs text-muted">
                          Protected (self)
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-5 pb-0">
          <CardTitle className="text-lg">Create staff account</CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="Full name"
              required
              placeholder="e.g. Sameer Khan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Email address"
              type="email"
              required
              placeholder="staff@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Temporary password"
              type="password"
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Select
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              options={[
                { value: "staff", label: "Staff (Dashboard, Leads, Customers, Stock)" },
                { value: "owner", label: "Owner (Full access)" },
              ]}
            />
            <div className="md:col-span-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={creating}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Create account
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
