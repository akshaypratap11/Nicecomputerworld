"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from "@/components/ui";
import { deleteBranchAction, saveBranchAction } from "@/app/admin/step8-actions";
import type { Branch } from "@/types/database";

export interface BranchesClientProps {
  initialBranches: Branch[];
  error: string | null;
}

function BranchEditorCard({
  branch,
  onSaved,
  onDeleted,
}: {
  branch: Branch;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const { toast } = useToast();
  const [name, setName] = React.useState(branch.name);
  const [address, setAddress] = React.useState(branch.address);
  const [phone, setPhone] = React.useState(branch.phone ?? "");
  const [mapUrl, setMapUrl] = React.useState(branch.map_url ?? "");
  const [timings, setTimings] = React.useState(branch.timings ?? "");
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveBranchAction({
      id: branch.id,
      name,
      address,
      phone,
      mapUrl,
      timings,
    });
    setSaving(false);
    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not save branch",
        description: res.error ?? "Please check the fields.",
      });
      return;
    }
    toast({ variant: "accent", title: "Branch updated" });
    onSaved();
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete branch "${branch.name}"?`)) return;
    setDeleting(true);
    const res = await deleteBranchAction(branch.id);
    setDeleting(false);
    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not delete branch",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    toast({ variant: "default", title: "Branch deleted" });
    onDeleted();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 p-5 pb-0">
        <CardTitle className="text-lg">{branch.name}</CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          loading={deleting}
          className="text-[#991B1B] hover:bg-[#FDECEC]"
          onClick={() => void handleDelete()}
          aria-label={`Delete ${branch.name}`}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </CardHeader>
      <CardContent className="p-5">
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input label="Branch name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input
            label="Address"
            required
            containerClassName="md:col-span-2"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <Input
            label="Timings"
            placeholder="e.g. Mon–Sat: 10:30 AM – 8:30 PM | Sun: 11:00 AM – 6:00 PM"
            value={timings}
            onChange={(e) => setTimings(e.target.value)}
          />
          <Input
            label="Google Maps URL"
            placeholder="https://maps.google.com/?q=..."
            value={mapUrl}
            onChange={(e) => setMapUrl(e.target.value)}
          />
          <div className="md:col-span-2">
            <Button type="submit" variant="primary" size="md" loading={saving}>
              Save branch
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function BranchesClient({ initialBranches, error }: BranchesClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [mapUrl, setMapUrl] = React.useState("");
  const [timings, setTimings] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const res = await saveBranchAction({ name, address, phone, mapUrl, timings });
    setCreating(false);
    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not add branch",
        description: res.error ?? "Please check the fields.",
      });
      return;
    }
    setName("");
    setAddress("");
    setPhone("");
    setMapUrl("");
    setTimings("");
    toast({ variant: "accent", title: "Branch added" });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Branches &amp; timings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Changes here update the public footer, home page Visit us section, and
          /visit page automatically.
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

      <div className="flex flex-col gap-5">
        {initialBranches.map((branch) => (
          <BranchEditorCard
            key={branch.id}
            branch={branch}
            onSaved={() => router.refresh()}
            onDeleted={() => router.refresh()}
          />
        ))}
      </div>

      <Card>
        <CardHeader className="p-5 pb-0">
          <CardTitle className="text-lg">Add new branch</CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="Branch name"
              required
              placeholder="e.g. Main Showroom"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Phone"
              placeholder="+91 63989 95988"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              label="Address"
              required
              containerClassName="md:col-span-2"
              placeholder="Shop address, landmark, city - PIN"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <Input
              label="Timings"
              placeholder="Mon–Sat: 10:30 AM – 8:30 PM | Sun: 11:00 AM – 6:00 PM"
              value={timings}
              onChange={(e) => setTimings(e.target.value)}
            />
            <Input
              label="Google Maps URL"
              placeholder="https://maps.google.com/?q=..."
              value={mapUrl}
              onChange={(e) => setMapUrl(e.target.value)}
            />
            <div className="md:col-span-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={creating}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Add branch
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
