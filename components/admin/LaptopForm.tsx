"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Check, Eye, Send, Star, Trash2, Upload } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  buttonVariants,
  useToast,
} from "@/components/ui";
import {
  createLaptopAction,
  registerPhotoAction,
  setLaptopPublishedAction,
  setMainPhotoAction,
  updateLaptopAction,
  updateStockQuantityAction,
} from "@/app/admin/laptop-actions";
import {
  isSupportedImageFile,
  resizeImageToWebP,
} from "@/lib/admin/image-resize";
import {
  MAX_PHOTOS_PER_LAPTOP,
  generateLaptopSlug,
} from "@/lib/admin/laptop-validation";
import { extractGenerationFromExtraSpecs } from "@/lib/catalog/spec-utils";
import type {
  AdminPhotoItem,
  AdminStockRow,
  AdminUnitRow,
} from "@/lib/data/admin-laptops";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/client";
import type { Laptop } from "@/types/database";
import { PhotoManager } from "./PhotoManager";
import { StockManager } from "./StockManager";

interface QueuedCreatePhoto {
  localId: string;
  file: File;
  previewUrl: string;
  isMain: boolean;
}

export interface LaptopFormProps {
  mode: "create" | "edit";
  initialLaptop?: Laptop | null;
  initialPhotos?: AdminPhotoItem[];
  initialStock?: AdminStockRow[];
  initialUnits?: AdminUnitRow[];
}

export function LaptopForm({
  mode,
  initialLaptop,
  initialPhotos = [],
  initialStock = [],
  initialUnits = [],
}: LaptopFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [brand, setBrand] = React.useState(initialLaptop?.brand ?? "");
  const [model, setModel] = React.useState(initialLaptop?.model ?? "");
  const [processor, setProcessor] = React.useState(initialLaptop?.processor ?? "");
  const [generation, setGeneration] = React.useState(
    extractGenerationFromExtraSpecs(initialLaptop?.extra_specs) ?? ""
  );
  const [ramGb, setRamGb] = React.useState(
    initialLaptop?.ram_gb ? String(initialLaptop.ram_gb) : ""
  );
  const [graphics, setGraphics] = React.useState(initialLaptop?.graphics ?? "");
  const [screenInch, setScreenInch] = React.useState(
    initialLaptop?.screen_inch ? String(initialLaptop.screen_inch) : ""
  );
  const [storageGb, setStorageGb] = React.useState(
    initialLaptop?.storage_gb ? String(initialLaptop.storage_gb) : ""
  );
  const [storageType, setStorageType] = React.useState(
    initialLaptop?.storage_type ?? ""
  );
  const [os, setOs] = React.useState(initialLaptop?.os ?? "");
  const [battery, setBattery] = React.useState(initialLaptop?.battery ?? "");
  const [weightKg, setWeightKg] = React.useState(
    initialLaptop?.weight_kg ? String(initialLaptop.weight_kg) : ""
  );
  const [color, setColor] = React.useState(initialLaptop?.color ?? "");
  const [warranty, setWarranty] = React.useState(initialLaptop?.warranty ?? "");
  const [description, setDescription] = React.useState(
    initialLaptop?.description ?? ""
  );
  const [isComingSoon, setIsComingSoon] = React.useState(
    initialLaptop?.is_coming_soon ?? false
  );

  const [isPublished, setIsPublished] = React.useState(
    initialLaptop?.is_published ?? false
  );
  const [photoCount, setPhotoCount] = React.useState(initialPhotos.length);
  const [queuedPhotos, setQueuedPhotos] = React.useState<QueuedCreatePhoto[]>([]);
  const [queuedDragOver, setQueuedDragOver] = React.useState(false);
  const [uploadProgressText, setUploadProgressText] = React.useState<string | null>(
    null
  );
  const queuedInputRef = React.useRef<HTMLInputElement>(null);
  const [createStockRows, setCreateStockRows] = React.useState<AdminStockRow[]>(
    initialStock
  );
  const [dirty, setDirty] = React.useState(false);
  const [savingMode, setSavingMode] = React.useState<"draft" | "publish" | null>(
    null
  );
  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, string | undefined>
  >({});

  // Warn before leaving with unsaved changes
  React.useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // Clean up object URLs for queued photos on unmount
  const queuedRef = React.useRef(queuedPhotos);
  React.useEffect(() => {
    queuedRef.current = queuedPhotos;
  }, [queuedPhotos]);
  React.useEffect(() => {
    return () => {
      for (const item of queuedRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleQueueFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const remaining = MAX_PHOTOS_PER_LAPTOP - queuedPhotos.length;
    if (remaining <= 0) {
      toast({
        variant: "error",
        title: "Photo limit reached",
        description: `Maximum ${MAX_PHOTOS_PER_LAPTOP} photos allowed per laptop.`,
      });
      return;
    }

    const added: QueuedCreatePhoto[] = [];
    for (const file of incoming) {
      if (!isSupportedImageFile(file)) {
        toast({
          variant: "error",
          title: "Unsupported file type",
          description: `${file.name} skipped. Use JPG, PNG, or WebP.`,
        });
        continue;
      }
      if (added.length >= remaining) {
        toast({
          variant: "default",
          title: "Extra photos skipped",
          description: `Maximum ${MAX_PHOTOS_PER_LAPTOP} photos per laptop.`,
        });
        break;
      }
      added.push({
        localId: `qp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        isMain: queuedPhotos.length === 0 && added.length === 0,
      });
    }

    if (added.length > 0) {
      setQueuedPhotos((prev) => [...prev, ...added]);
      setDirty(true);
    }
  };

  const removeQueuedPhoto = (localId: string) => {
    setQueuedPhotos((prev) => {
      const target = prev.find((p) => p.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((p) => p.localId !== localId);
      if (target?.isMain && next[0]) {
        next[0] = { ...next[0], isMain: true };
      }
      return next;
    });
    setDirty(true);
  };

  const setQueuedMain = (localId: string) => {
    setQueuedPhotos((prev) =>
      prev.map((p) => ({ ...p, isMain: p.localId === localId }))
    );
  };

  const markDirty = () => {
    if (!dirty) setDirty(true);
  };

  const previewSlug = isPublished
    ? initialLaptop?.slug ?? ""
    : generateLaptopSlug(brand, model);

  const buildPayload = () => ({
    brand,
    model,
    processor,
    generation,
    ram_gb: ramGb,
    graphics,
    screen_inch: screenInch,
    storage_gb: storageGb,
    storage_type: storageType,
    os,
    battery,
    weight_kg: weightKg,
    color,
    warranty,
    description,
    use_tags: [],
    is_coming_soon: isComingSoon,
  });

  const handleSave = async (publishAfterSave: boolean) => {
    setFormError(null);
    setFieldErrors({});
    setSavingMode(publishAfterSave ? "publish" : "draft");

    const payload = buildPayload();

    if (mode === "create") {
      if (publishAfterSave && queuedPhotos.length === 0) {
        setSavingMode(null);
        setFormError("Add at least one photo before publishing, or save as draft.");
        return;
      }

      const res = await createLaptopAction(payload);
      if (!res.ok || !res.data) {
        setSavingMode(null);
        setFormError(res.error ?? "Could not save laptop details.");
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }

      const newLaptopId = res.data.id;

      // Save branch stock quantities entered during creation
      if (createStockRows.length > 0) {
        await Promise.all(
          createStockRows.map((row) =>
            updateStockQuantityAction({
              laptopId: newLaptopId,
              branchId: row.branchId,
              quantity: Math.max(0, row.quantity),
            })
          )
        );
      }

      let uploadedCount = 0;

      if (queuedPhotos.length > 0) {
        const supabase = createClient();
        for (let i = 0; i < queuedPhotos.length; i++) {
          const item = queuedPhotos[i];
          setUploadProgressText(
            `Uploading photo ${i + 1} of ${queuedPhotos.length}…`
          );
          try {
            const webpBlob = await resizeImageToWebP(item.file);
            const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
            const storagePath = `${newLaptopId}/${fileName}`;
            const { error: uploadError } = await supabase.storage
              .from("laptop-photos")
              .upload(storagePath, webpBlob, {
                contentType: "image/webp",
                upsert: false,
              });
            if (uploadError) continue;
            const reg = await registerPhotoAction(newLaptopId, storagePath);
            if (reg.ok && reg.data) {
              uploadedCount += 1;
              if (item.isMain && !reg.data.isMain) {
                await setMainPhotoAction(newLaptopId, reg.data.id);
              }
            }
          } catch {
            // Continue uploading remaining photos
          }
        }
        setUploadProgressText(null);
      }

      if (publishAfterSave && uploadedCount > 0) {
        await setLaptopPublishedAction(newLaptopId, true);
      }

      setSavingMode(null);
      setDirty(false);
      toast({
        variant: "accent",
        title:
          publishAfterSave && uploadedCount > 0
            ? "Laptop published"
            : "Laptop draft saved",
        description:
          uploadedCount > 0
            ? `${uploadedCount} photo(s) uploaded. You can now set branch stock.`
            : "Add at least one photo, then publish to show this laptop online.",
      });
      router.push(`/admin/laptops/${newLaptopId}`);
      return;
    }

    if (!initialLaptop) return;

    const res = await updateLaptopAction(
      initialLaptop.id,
      payload,
      publishAfterSave
    );
    setSavingMode(null);

    if (!res.ok || !res.data) {
      setFormError(res.error ?? "Could not save changes.");
      setFieldErrors(res.fieldErrors ?? {});
      return;
    }

    setDirty(false);
    setIsPublished(res.data.isPublished);
    toast({
      variant: "accent",
      title: publishAfterSave ? "Laptop published" : "Changes saved",
    });
    router.refresh();
  };

  const isBusy = savingMode !== null;

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {mode === "create" ? "Add laptop" : "Edit laptop"}
            </h1>
            {mode === "edit" ? (
              <Badge variant={isPublished ? "accent" : "neutral"} size="sm" dot>
                {isPublished ? "Published" : "Not published"}
              </Badge>
            ) : null}
            {dirty ? (
              <Badge variant="warning" size="sm">
                Unsaved changes
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 font-mono text-xs text-muted">
            Slug: /laptops/{previewSlug || "auto-generated"}
            {isPublished ? " (locked after publishing)" : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "edit" && initialLaptop ? (
            <Link
              href={`/admin/laptops/${initialLaptop.id}/preview`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>Preview</span>
            </Link>
          ) : null}

          {mode === "create" ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={savingMode === "draft"}
                loadingText={uploadProgressText ?? "Saving…"}
                disabled={isBusy}
                onClick={() => void handleSave(false)}
              >
                Save draft
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={savingMode === "publish"}
                loadingText={uploadProgressText ?? "Publishing…"}
                disabled={isBusy}
                leftIcon={<Send className="h-4 w-4" />}
                onClick={() => void handleSave(true)}
              >
                {queuedPhotos.length > 0 ? "Save & Publish" : "Continue to photos"}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={savingMode === "publish"}
              disabled={isBusy}
              leftIcon={<Send className="h-4 w-4" />}
              onClick={() => void handleSave(true)}
            >
              {isPublished ? "Publish changes" : "Publish"}
            </Button>
          )}
        </div>
      </div>

      <ol
        aria-label="Laptop setup steps"
        className="grid grid-cols-1 gap-3 rounded-[var(--radius-card)] border border-line bg-white p-4 sm:grid-cols-3 sm:p-5"
      >
        {[
          { number: "01", title: "Add details", note: "Specs and overview" },
          {
            number: "02",
            title: "Photos & stock",
            note: mode === "create" ? "Continue to add photos" : "Upload and manage",
          },
          { number: "03", title: "Publish", note: "Make it visible online" },
        ].map((step, index) => {
          const activeStep = mode === "create" ? index === 0 : index === 1;
          const completedStep = mode === "edit" && index === 0;

          return (
            <li key={step.number} className="flex items-center gap-3">
              <span
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  activeStep || completedStep
                    ? "bg-ink text-white"
                    : "border border-line bg-white text-muted"
                }`}
              >
                {completedStep ? <Check className="h-4 w-4" aria-hidden="true" /> : step.number}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink">{step.title}</span>
                <span className="block text-xs text-muted">{step.note}</span>
              </span>
            </li>
          );
        })}
      </ol>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#F3C6C6] bg-[#FDECEC] px-4 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      {/* 1. Basic */}
      <Card>
        <CardHeader className="p-6 pb-0">
          <CardTitle>Basic</CardTitle>
          <CardDescription>
            Core identity and categories. Slug is generated from brand and model
            and cannot change after publishing.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <Input
            label="Brand"
            required
            placeholder="e.g. Lenovo"
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              markDirty();
            }}
            error={fieldErrors.brand}
          />
          <Input
            label="Model"
            required
            placeholder="e.g. ThinkPad E14 Gen 6"
            value={model}
            onChange={(e) => {
              setModel(e.target.value);
              markDirty();
            }}
            error={fieldErrors.model}
          />

          <div className="md:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={isComingSoon}
                onChange={(e) => {
                  setIsComingSoon(e.target.checked);
                  markDirty();
                }}
                className="h-4 w-4 rounded border-line accent-[#0F5C4D]"
              />
              <span>Mark as Coming soon (shows Notify me publicly)</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* 2. Performance */}
      <Card>
        <CardHeader className="p-6 pb-0">
          <CardTitle>Performance</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Processor"
            placeholder="e.g. Intel Core Ultra 5 125U"
            value={processor}
            onChange={(e) => {
              setProcessor(e.target.value);
              markDirty();
            }}
            error={fieldErrors.processor}
          />
          <Input
            label="Generation"
            placeholder="e.g. 13th Gen"
            value={generation}
            onChange={(e) => {
              setGeneration(e.target.value);
              markDirty();
            }}
            error={fieldErrors.generation}
          />
          <Input
            label="RAM (GB)"
            type="number"
            min={1}
            step={1}
            placeholder="e.g. 16"
            value={ramGb}
            onChange={(e) => {
              setRamGb(e.target.value);
              markDirty();
            }}
            error={fieldErrors.ram_gb}
          />
          <Input
            label="Graphics"
            placeholder="e.g. Intel Graphics"
            value={graphics}
            onChange={(e) => {
              setGraphics(e.target.value);
              markDirty();
            }}
            error={fieldErrors.graphics}
          />
        </CardContent>
      </Card>

      {/* 3. Display */}
      <Card>
        <CardHeader className="p-6 pb-0">
          <CardTitle>Display</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <Input
            label="Screen size (inches)"
            type="number"
            step="0.1"
            min={8}
            max={25}
            placeholder="e.g. 14.0"
            value={screenInch}
            onChange={(e) => {
              setScreenInch(e.target.value);
              markDirty();
            }}
            error={fieldErrors.screen_inch}
          />
        </CardContent>
      </Card>

      {/* 4. Storage */}
      <Card>
        <CardHeader className="p-6 pb-0">
          <CardTitle>Storage</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <Input
            label="Storage capacity (GB)"
            type="number"
            min={16}
            step={1}
            placeholder="e.g. 512 or 1024"
            value={storageGb}
            onChange={(e) => {
              setStorageGb(e.target.value);
              markDirty();
            }}
            error={fieldErrors.storage_gb}
          />
          <Input
            label="Storage type"
            placeholder="e.g. NVMe SSD"
            value={storageType}
            onChange={(e) => {
              setStorageType(e.target.value);
              markDirty();
            }}
            error={fieldErrors.storage_type}
          />
        </CardContent>
      </Card>

      {/* 5. Other */}
      <Card>
        <CardHeader className="p-6 pb-0">
          <CardTitle>Other</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <Input
            label="Operating system"
            placeholder="e.g. Windows 11 Home"
            value={os}
            onChange={(e) => {
              setOs(e.target.value);
              markDirty();
            }}
            error={fieldErrors.os}
          />
          <Input
            label="Battery"
            placeholder="e.g. 57 Wh"
            value={battery}
            onChange={(e) => {
              setBattery(e.target.value);
              markDirty();
            }}
            error={fieldErrors.battery}
          />
          <Input
            label="Weight (kg)"
            type="number"
            step="0.01"
            min={0.3}
            max={10}
            placeholder="e.g. 1.44"
            value={weightKg}
            onChange={(e) => {
              setWeightKg(e.target.value);
              markDirty();
            }}
            error={fieldErrors.weight_kg}
          />
          <Input
            label="Colour"
            placeholder="e.g. Graphite Black"
            value={color}
            onChange={(e) => {
              setColor(e.target.value);
              markDirty();
            }}
            error={fieldErrors.color}
          />
          <Input
            label="Warranty"
            placeholder="e.g. 1 Year Onsite"
            value={warranty}
            onChange={(e) => {
              setWarranty(e.target.value);
              markDirty();
            }}
            error={fieldErrors.warranty}
            containerClassName="md:col-span-2"
          />
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="laptop-desc" className="text-sm font-medium text-ink">
              Description
            </label>
            <textarea
              id="laptop-desc"
              rows={4}
              placeholder="Short factual overview of this laptop…"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                markDirty();
              }}
              className="w-full rounded-[var(--radius-control)] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
            />
          </div>
        </CardContent>
      </Card>

      {/* 6. Photos */}
      <Card>
        <CardHeader className="p-6 pb-0">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Photos</CardTitle>
            <Badge
              variant={
                (mode === "edit" ? photoCount : queuedPhotos.length) > 0
                  ? "accent"
                  : "warning"
              }
              size="sm"
            >
              {mode === "edit" ? photoCount : queuedPhotos.length} / {MAX_PHOTOS_PER_LAPTOP}
            </Badge>
          </div>
          <CardDescription>
            Add 2 to 3 photos (up to 8). When published, customers can slide
            through them on the product page.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {mode === "edit" && initialLaptop ? (
            <PhotoManager
              laptopId={initialLaptop.id}
              initialPhotos={initialPhotos}
              onPhotosCountChange={setPhotoCount}
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (queuedPhotos.length < MAX_PHOTOS_PER_LAPTOP) {
                    setQueuedDragOver(true);
                  }
                }}
                onDragLeave={() => setQueuedDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setQueuedDragOver(false);
                  if (e.dataTransfer.files) {
                    handleQueueFiles(e.dataTransfer.files);
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed px-4 py-7 text-center transition-colors",
                  queuedDragOver
                    ? "border-ink bg-[#F4F4F5]"
                    : "border-line bg-[#FAFAFA] hover:border-ink/40"
                )}
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-line bg-white text-ink">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">
                    Select 2–3 laptop photos (front, keyboard, side)
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    JPG, PNG, or WebP. Converted to WebP automatically on save.
                  </p>
                </div>
                <input
                  ref={queuedInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={isBusy || queuedPhotos.length >= MAX_PHOTOS_PER_LAPTOP}
                  onChange={(e) => {
                    if (e.target.files) {
                      handleQueueFiles(e.target.files);
                      e.target.value = "";
                    }
                  }}
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy || queuedPhotos.length >= MAX_PHOTOS_PER_LAPTOP}
                  onClick={() => queuedInputRef.current?.click()}
                >
                  Choose photos
                </Button>
              </div>

              {queuedPhotos.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {queuedPhotos.map((item, idx) => (
                    <div
                      key={item.localId}
                      className={cn(
                        "overflow-hidden rounded-[var(--radius-card)] border bg-white",
                        item.isMain ? "border-ink" : "border-line"
                      )}
                    >
                      <div className="relative aspect-[4/3] w-full bg-[#FAFAFA]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.previewUrl}
                          alt={`Selected photo ${idx + 1}`}
                          className="h-full w-full object-contain p-1"
                        />
                        {item.isMain ? (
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
                        {!item.isMain ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs"
                            onClick={() => setQueuedMain(item.localId)}
                          >
                            <Star className="mr-1 h-3.5 w-3.5" />
                            Main
                          </Button>
                        ) : (
                          <span className="px-2 text-[11px] font-medium text-muted">
                            Cover photo
                          </span>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted hover:text-[#991B1B]"
                          aria-label="Remove photo"
                          onClick={() => removeQueuedPhoto(item.localId)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  loading={savingMode === "draft"}
                  loadingText={uploadProgressText ?? "Saving…"}
                  disabled={isBusy}
                  onClick={() => void handleSave(false)}
                >
                  Save draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  loading={savingMode === "publish"}
                  loadingText={uploadProgressText ?? "Publishing…"}
                  disabled={isBusy}
                  leftIcon={<Send className="h-4 w-4" />}
                  rightIcon={queuedPhotos.length === 0 ? <ArrowRight className="h-4 w-4" /> : undefined}
                  onClick={() => void handleSave(queuedPhotos.length > 0)}
                >
                  {queuedPhotos.length > 0 ? "Save & Publish" : "Continue to photos"}
                </Button>
              </div>
            </div>
          )}
          {mode === "edit" && initialLaptop ? (
            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                variant="primary"
                size="md"
                loading={savingMode === "publish"}
                disabled={isBusy}
                leftIcon={<Send className="h-4 w-4" />}
                onClick={() => void handleSave(true)}
              >
                {isPublished ? "Publish changes" : "Publish laptop"}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 7. Stock & Serials */}
      <Card>
        <CardHeader className="p-6 pb-0">
          <CardTitle>Stock</CardTitle>
          <CardDescription>
            {mode === "create"
              ? "Set how many units are available per branch (set 0 if out of stock)."
              : "Manage quantity per branch and track serial numbers."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {mode === "edit" && initialLaptop ? (
            <StockManager
              laptopId={initialLaptop.id}
              initialStock={initialStock}
              initialUnits={initialUnits}
            />
          ) : createStockRows.length > 0 ? (
            <div className="flex flex-col gap-3">
              {createStockRows.map((row) => (
                <div
                  key={row.branchId}
                  className="flex flex-col gap-2 rounded-[var(--radius-control)] border border-line bg-[#FAFAFA] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-sm font-medium text-ink">
                    {row.branchName}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted">Quantity:</span>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`Quantity at ${row.branchName}`}
                      containerClassName="w-24"
                      className="h-10 text-center"
                      value={String(row.quantity)}
                      onChange={(e) => {
                        const nextVal = Math.max(
                          0,
                          Number.parseInt(e.target.value || "0", 10) || 0
                        );
                        setCreateStockRows((prev) =>
                          prev.map((item) =>
                            item.branchId === row.branchId
                              ? { ...item, quantity: nextVal }
                              : item
                          )
                        );
                        markDirty();
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">
              No branches found. Add a branch in Branches first to set stock.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
