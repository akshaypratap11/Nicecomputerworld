"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from "@/components/ui";
import {
  createBannerAction,
  deleteBannerAction,
  reorderBannersAction,
  toggleBannerActiveAction,
} from "@/app/admin/banner-actions";
import {
  isSupportedImageFile,
  resizeImageToWebP,
} from "@/lib/admin/image-resize";
import type { BannerItem } from "@/lib/data/banners";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";

export interface BannersClientProps {
  initialBanners: BannerItem[];
  error: string | null;
}

export function BannersClient({ initialBanners, error }: BannersClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [prevInitial, setPrevInitial] = React.useState(initialBanners);
  const [banners, setBanners] = React.useState<BannerItem[]>(initialBanners);
  if (initialBanners !== prevInitial) {
    setPrevInitial(initialBanners);
    setBanners(initialBanners);
  }

  const [file, setFile] = React.useState<File | null>(null);
  const [title, setTitle] = React.useState("");
  const [link, setLink] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [uploadStatus, setUploadStatus] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast({
        variant: "error",
        title: "Choose an image",
        description: "Select a JPG, PNG, or WebP banner image first.",
      });
      return;
    }
    if (!isSupportedImageFile(file)) {
      toast({
        variant: "error",
        title: "Unsupported image",
        description: "Only JPG, PNG, and WebP images are allowed.",
      });
      return;
    }

    setUploading(true);
    setUploadStatus("Resizing to WebP…");

    try {
      const webpBlob = await resizeImageToWebP(file);
      setUploadStatus("Uploading to storage…");

      const supabase = createClient();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
      const { error: storageError } = await supabase.storage
        .from("banners")
        .upload(fileName, webpBlob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (storageError) {
        throw new Error(storageError.message || "Storage upload failed.");
      }

      setUploadStatus("Saving banner…");
      const res = await createBannerAction({
        imagePath: fileName,
        title,
        link,
      });

      if (!res.ok) {
        throw new Error(res.error ?? "Failed to save banner.");
      }

      setFile(null);
      setTitle("");
      setLink("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast({ variant: "accent", title: "Banner added" });
      router.refresh();
    } catch (err) {
      toast({
        variant: "error",
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setUploading(false);
      setUploadStatus(null);
    }
  };

  const handleToggle = async (banner: BannerItem) => {
    setBusyId(banner.id);
    const res = await toggleBannerActiveAction(banner.id, !banner.isActive);
    setBusyId(null);
    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not update banner",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    toast({
      variant: "accent",
      title: !banner.isActive ? "Banner shown on home page" : "Banner hidden",
    });
    router.refresh();
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setBanners(next);
    setBusyId(moved.id);

    const res = await reorderBannersAction(next.map((b) => b.id));
    setBusyId(null);
    if (!res.ok) {
      setBanners(banners);
      toast({
        variant: "error",
        title: "Could not reorder banners",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    router.refresh();
  };

  const handleDelete = async (banner: BannerItem) => {
    if (!window.confirm(`Delete banner "${banner.title}"?`)) return;
    setBusyId(banner.id);
    const res = await deleteBannerAction(banner.id);
    setBusyId(null);
    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not delete banner",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    toast({ variant: "default", title: "Banner deleted" });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Home page banners
        </h1>
        <p className="mt-1 text-sm text-muted">
          Add a wide promotion here and it appears in the homepage carousel as
          soon as it is uploaded. New banners are active by default. Use a wide
          16:5 image for the best fit; uploads are resized and converted to WebP.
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

      {/* Upload new banner */}
      <Card>
        <CardHeader className="p-5 pb-0">
          <CardTitle className="text-lg">Add banner</CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleUpload} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="Banner title"
              required
              placeholder="e.g. Back to college laptops in store"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label="Optional link (internal /path or https://)"
              placeholder="/laptops"
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label htmlFor="banner-file" className="text-sm font-medium text-ink">
                Banner image (JPG, PNG, or WebP)
              </label>
              <input
                ref={fileInputRef}
                id="banner-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 text-sm text-muted file:mr-3 file:rounded-[var(--radius-control)] file:border file:border-line file:bg-bg file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink"
              />
            </div>

            <div className="flex items-center gap-3 md:col-span-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={uploading}
                loadingText={uploadStatus ?? "Uploading…"}
                leftIcon={<Upload className="h-4 w-4" />}
              >
                Upload banner
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Existing banners */}
      {banners.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted">
            No banners uploaded yet. The banner section stays hidden on the home
            page until at least one active banner exists.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {banners.map((banner, index) => {
            const isBusy = busyId === banner.id;
            return (
              <Card
                key={banner.id}
                className={cn(isBusy && "opacity-60")}
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="aspect-[16/6] w-full shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line bg-[#F4F3EF] sm:w-52">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-ink">{banner.title}</p>
                      <Badge
                        variant={banner.isActive ? "accent" : "outline"}
                        size="sm"
                        dot
                      >
                        {banner.isActive ? "Visible" : "Hidden"}
                      </Badge>
                    </div>
                    <p className="mt-1 truncate font-mono text-xs text-muted">
                      {banner.link || "No link"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={isBusy || index === 0}
                      className="h-9 w-9"
                      aria-label="Move banner up"
                      onClick={() => void handleMove(index, -1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={isBusy || index === banners.length - 1}
                      className="h-9 w-9"
                      aria-label="Move banner down"
                      onClick={() => void handleMove(index, 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      className="h-9"
                      leftIcon={
                        banner.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )
                      }
                      onClick={() => void handleToggle(banner)}
                    >
                      {banner.isActive ? "Hide" : "Show"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      className="h-9 w-9 text-[#991B1B] hover:bg-[#FDECEC]"
                      aria-label={`Delete ${banner.title}`}
                      onClick={() => void handleDelete(banner)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
