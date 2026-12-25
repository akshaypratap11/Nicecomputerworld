"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge, Button, useToast } from "@/components/ui";
import {
  deletePhotoAction,
  registerPhotoAction,
  reorderPhotosAction,
  setMainPhotoAction,
} from "@/app/admin/laptop-actions";
import {
  isSupportedImageFile,
  resizeImageToWebP,
} from "@/lib/admin/image-resize";
import { MAX_PHOTOS_PER_LAPTOP } from "@/lib/admin/laptop-validation";
import type { AdminPhotoItem } from "@/lib/data/admin-laptops";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/client";

interface UploadItem {
  localId: string;
  file: File;
  fileName: string;
  progress: "resizing" | "uploading" | "saving" | "error";
  error?: string;
}

export interface PhotoManagerProps {
  laptopId: string;
  initialPhotos: AdminPhotoItem[];
  onPhotosCountChange?: (count: number) => void;
}

export function PhotoManager({
  laptopId,
  initialPhotos,
  onPhotosCountChange,
}: PhotoManagerProps) {
  const router = useRouter();
  const { toast } = useToast();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [prevInitial, setPrevInitial] = React.useState(initialPhotos);
  const [photos, setPhotos] = React.useState<AdminPhotoItem[]>(initialPhotos);
  const [uploads, setUploads] = React.useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = React.useState(false);
  const [busyPhotoId, setBusyPhotoId] = React.useState<string | null>(null);

  if (initialPhotos !== prevInitial) {
    setPrevInitial(initialPhotos);
    setPhotos(initialPhotos);
  }

  React.useEffect(() => {
    onPhotosCountChange?.(photos.length);
  }, [photos.length, onPhotosCountChange]);

  const updateUpload = (localId: string, patch: Partial<UploadItem>) => {
    setUploads((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
    );
  };

  const processSingleUpload = async (item: UploadItem) => {
    updateUpload(item.localId, { progress: "resizing", error: undefined });

    try {
      const webpBlob = await resizeImageToWebP(item.file);
      updateUpload(item.localId, { progress: "uploading" });

      const supabase = createClient();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
      const storagePath = `${laptopId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("laptop-photos")
        .upload(storagePath, webpBlob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message || "Storage upload failed.");
      }

      updateUpload(item.localId, { progress: "saving" });
      const result = await registerPhotoAction(laptopId, storagePath);
      if (!result.ok || !result.data) {
        throw new Error(result.error ?? "Failed to save photo record.");
      }

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
      const newPhoto: AdminPhotoItem = {
        id: result.data.id,
        laptopId,
        path: result.data.path,
        url: `${supabaseUrl}/storage/v1/object/public/laptop-photos/${result.data.path}`,
        isMain: result.data.isMain,
        sortOrder: result.data.sortOrder,
      };

      setPhotos((prev) => [...prev, newPhoto]);
      setUploads((prev) => prev.filter((u) => u.localId !== item.localId));
      router.refresh();
    } catch (err) {
      updateUpload(item.localId, {
        progress: "error",
        error: err instanceof Error ? err.message : "Upload failed.",
      });
    }
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const remaining = MAX_PHOTOS_PER_LAPTOP - photos.length - uploads.filter((u) => u.progress !== "error").length;
    if (remaining <= 0) {
      toast({
        variant: "error",
        title: "Photo limit reached",
        description: `Maximum ${MAX_PHOTOS_PER_LAPTOP} photos allowed per product.`,
      });
      return;
    }

    const accepted: File[] = [];
    for (const file of incoming) {
      if (!isSupportedImageFile(file)) {
        toast({
          variant: "error",
          title: "Unsupported file type",
          description: `${file.name} was skipped. Use JPG, PNG, or WebP.`,
        });
        continue;
      }
      if (accepted.length >= remaining) {
        toast({
          variant: "default",
          title: "Extra photos skipped",
          description: `Only ${remaining} more photo(s) can be added (max ${MAX_PHOTOS_PER_LAPTOP}).`,
        });
        break;
      }
      accepted.push(file);
    }

    if (accepted.length === 0) return;

    const queued: UploadItem[] = accepted.map((file) => ({
      localId: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      fileName: file.name,
      progress: "resizing",
    }));

    setUploads((prev) => [...prev, ...queued]);

    for (const item of queued) {
      await processSingleUpload(item);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;

    const next = [...photos];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setPhotos(next);
    setBusyPhotoId(moved.id);

    const res = await reorderPhotosAction(
      laptopId,
      next.map((p) => p.id)
    );
    setBusyPhotoId(null);

    if (!res.ok) {
      setPhotos(photos);
      toast({
        variant: "error",
        title: "Could not reorder",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    router.refresh();
  };

  const handleSetMain = async (photoId: string) => {
    setBusyPhotoId(photoId);
    const res = await setMainPhotoAction(laptopId, photoId);
    setBusyPhotoId(null);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not set main photo",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    setPhotos((prev) => prev.map((p) => ({ ...p, isMain: p.id === photoId })));
    toast({ variant: "accent", title: "Main photo updated" });
    router.refresh();
  };

  const handleDelete = async (photoId: string) => {
    setBusyPhotoId(photoId);
    const res = await deletePhotoAction(laptopId, photoId);
    setBusyPhotoId(null);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not delete photo",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    toast({ variant: "default", title: "Photo deleted" });
    router.refresh();
  };

  const canAddMore = photos.length < MAX_PHOTOS_PER_LAPTOP;

  return (
    <div className="flex flex-col gap-5">
      {/* Dropzone & file/camera trigger */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (canAddMore) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (canAddMore && e.dataTransfer.files) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed px-4 py-8 text-center transition-colors",
          dragOver
            ? "border-accent bg-[#EAF3F0]"
            : "border-line bg-bg hover:border-ink/35",
          !canAddMore && "opacity-60"
        )}
      >
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-line bg-surface text-ink">
          <Upload className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-medium text-ink">
            {canAddMore
              ? "Drag & drop photos or choose from gallery / camera"
              : `Maximum of ${MAX_PHOTOS_PER_LAPTOP} photos reached`}
          </p>
          <p className="mt-1 text-xs text-muted">
            JPG, PNG, or WebP. Resized automatically to max 1600px WebP. (
            {photos.length} / {MAX_PHOTOS_PER_LAPTOP})
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={!canAddMore}
          onChange={(e) => {
            if (e.target.files) {
              void handleFiles(e.target.files);
              e.target.value = "";
            }
          }}
          className="sr-only"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canAddMore}
          onClick={() => inputRef.current?.click()}
        >
          Choose photos
        </Button>
      </div>

      {/* Active / failed uploads */}
      {uploads.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {uploads.map((item) => (
            <li
              key={item.localId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-line bg-surface px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{item.fileName}</p>
                {item.progress === "error" ? (
                  <p className="mt-0.5 flex items-center gap-1 text-[#991B1B]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.error ?? "Upload failed"}</span>
                  </p>
                ) : (
                  <p className="mt-0.5 text-muted">
                    {item.progress === "resizing"
                      ? "Resizing to WebP…"
                      : item.progress === "uploading"
                        ? "Uploading to storage…"
                        : "Saving record…"}
                  </p>
                )}
              </div>

              {item.progress === "error" ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => void processSingleUpload(item)}
                  >
                    Retry
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8"
                    onClick={() =>
                      setUploads((prev) =>
                        prev.filter((u) => u.localId !== item.localId)
                      )
                    }
                  >
                    Dismiss
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {/* Uploaded photos grid */}
      {photos.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {photos.map((photo, index) => {
            const isBusy = busyPhotoId === photo.id;
            return (
              <div
                key={photo.id}
                className={cn(
                  "overflow-hidden rounded-[var(--radius-card)] border bg-surface",
                  photo.isMain ? "border-accent" : "border-line",
                  isBusy && "opacity-60"
                )}
              >
                <div className="relative aspect-[4/3] w-full bg-[#F4F3EF]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={`Laptop photo ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {photo.isMain ? (
                    <Badge
                      variant="accent"
                      size="sm"
                      className="absolute top-2 left-2"
                    >
                      Main
                    </Badge>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-1 border-t border-line p-2">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy || index === 0}
                      className="h-8 w-8"
                      aria-label="Move photo earlier"
                      onClick={() => void handleMove(index, -1)}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy || index === photos.length - 1}
                      className="h-8 w-8"
                      aria-label="Move photo later"
                      onClick={() => void handleMove(index, 1)}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    {!photo.isMain ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        className="h-8 w-8 text-muted hover:text-accent"
                        aria-label="Set as main photo"
                        onClick={() => void handleSetMain(photo.id)}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      className="h-8 w-8 text-muted hover:text-[#991B1B]"
                      aria-label="Delete photo"
                      onClick={() => void handleDelete(photo.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
