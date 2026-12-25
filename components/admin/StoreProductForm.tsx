"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowRight, Check, Plus, Send, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, buttonVariants, useToast } from "@/components/ui";
import { STORE_PRODUCT_CATEGORY_LABELS, type StoreProductCategory } from "@/lib/catalog/store-products";
import type { AdminPhotoItem, AdminStockRow, AdminUnitRow } from "@/lib/data/admin-laptops";
import type { AdminStoreProduct } from "@/lib/data/admin-store-products";
import { PhotoManager } from "./PhotoManager";
import { StockManager } from "./StockManager";
import { createStoreProductAction, updateStoreProductAction } from "@/app/admin/store-product-actions";

export function StoreProductForm({
  mode,
  category,
  product,
  initialPhotos = [],
  initialStock = [],
  initialUnits = [],
}: {
  mode: "create" | "edit";
  category: StoreProductCategory;
  product?: AdminStoreProduct | null;
  initialPhotos?: AdminPhotoItem[];
  initialStock?: AdminStockRow[];
  initialUnits?: AdminUnitRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [brand, setBrand] = React.useState(product?.brand ?? "");
  const [model, setModel] = React.useState(product?.model ?? "");
  const [description, setDescription] = React.useState(product?.description ?? "");
  const [warranty, setWarranty] = React.useState(product?.warranty ?? "");
  const [isComingSoon, setIsComingSoon] = React.useState(product?.isComingSoon ?? false);
  const [specs, setSpecs] = React.useState<Array<{ label: string; value: string }>>(
    Object.entries(product?.extraSpecs ?? {}).map(([label, value]) => ({ label, value }))
  );
  const [dirty, setDirty] = React.useState(false);
  const [saving, setSaving] = React.useState<"draft" | "publish" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [photoCount, setPhotoCount] = React.useState(initialPhotos.length);

  React.useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  const addSpec = () => { setSpecs((current) => [...current, { label: "", value: "" }]); setDirty(true); };
  const updateSpec = (index: number, field: "label" | "value", value: string) => {
    setSpecs((current) => current.map((spec, i) => i === index ? { ...spec, [field]: value } : spec));
    setDirty(true);
  };
  const removeSpec = (index: number) => { setSpecs((current) => current.filter((_, i) => i !== index)); setDirty(true); };

  const save = async (publish: boolean) => {
    setError(null);
    setSaving(publish ? "publish" : "draft");
    const extraSpecs = Object.fromEntries(specs.filter((spec) => spec.label.trim() && spec.value.trim()).map((spec) => [spec.label.trim(), spec.value.trim()]));
    const payload = { category, brand, model, description, warranty, is_coming_soon: isComingSoon, extra_specs: extraSpecs };

    if (mode === "create") {
      const result = await createStoreProductAction(payload);
      setSaving(null);
      if (!result.ok || !result.data) { setError(result.error ?? "Could not save product draft."); return; }
      setDirty(false);
      toast({ variant: "accent", title: "Details saved", description: "Add at least one photo, then publish to show this product online." });
      router.push(`/admin/products/${result.data.id}`);
      return;
    }

    if (!product) { setSaving(null); return; }
    const result = await updateStoreProductAction(product.id, payload, publish);
    setSaving(null);
    if (!result.ok) { setError(result.error ?? "Could not save product."); return; }
    setDirty(false);
    toast({ variant: "accent", title: publish ? "Product published" : "Product saved" });
    router.refresh();
  };

  const isPublished = product?.isPublished ?? false;

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">{mode === "create" ? "Add product" : "Edit product"}</h1>
            <Badge size="sm">{STORE_PRODUCT_CATEGORY_LABELS[category]}</Badge>
            {mode === "edit" ? <Badge variant={isPublished ? "accent" : "outline"} size="sm" dot>{isPublished ? "Published" : "Not published"}</Badge> : null}
            {dirty ? <Badge variant="warning" size="sm">Unsaved changes</Badge> : null}
          </div>
          <p className="mt-1 text-xs text-muted">Specs are flexible: add only details supplied for this product. No price fields.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {mode === "create" ? (
            <Button type="button" variant="primary" size="sm" loading={saving === "draft"} disabled={saving !== null} rightIcon={<ArrowRight className="h-4 w-4" />} onClick={() => void save(false)}>Continue to photos</Button>
          ) : (
            <Button type="button" variant="primary" size="sm" loading={saving === "publish"} disabled={saving !== null} leftIcon={<Send className="h-4 w-4" />} onClick={() => void save(true)}>{isPublished ? "Publish changes" : "Publish"}</Button>
          )}
        </div>
      </div>

      {error ? <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[#F3C6C6] bg-[#FDECEC] p-3 text-sm text-[#991B1B]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}</div> : null}

      <ol className="grid grid-cols-1 gap-3 rounded-[var(--radius-card)] border border-line bg-white p-4 sm:grid-cols-3">
        {["Product details", "Photos & branch stock", "Publish"].map((step, index) => {
          const complete = mode === "edit" && index === 0;
          const active = mode === "create" ? index === 0 : index === 1;
          return <li key={step} className="flex items-center gap-3"><span className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${active || complete ? "bg-ink text-white" : "border border-line text-muted"}`}>{complete ? <Check className="h-4 w-4" aria-hidden="true" /> : `0${index + 1}`}</span><span className="text-sm font-medium text-ink">{step}</span></li>;
        })}
      </ol>

      <Card>
        <CardHeader className="p-6 pb-0"><CardTitle>Product details</CardTitle><CardDescription>Use the exact details supplied for the item. These details appear on its public product page.</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          <Input label="Category" value={STORE_PRODUCT_CATEGORY_LABELS[category]} readOnly />
          <Input label="Brand" required value={brand} onChange={(event) => { setBrand(event.target.value); setDirty(true); }} />
          <Input label="Model" required value={model} onChange={(event) => { setModel(event.target.value); setDirty(true); }} />
          <Input label="Warranty" value={warranty} placeholder="Optional" onChange={(event) => { setWarranty(event.target.value); setDirty(true); }} />
          <div className="flex items-center gap-3 rounded-[var(--radius-control)] border border-line px-3 py-2.5 md:col-span-2">
            <input id="product-coming-soon" type="checkbox" checked={isComingSoon} onChange={(event) => { setIsComingSoon(event.target.checked); setDirty(true); }} className="h-4 w-4 accent-[#0A0A0A]" />
            <label htmlFor="product-coming-soon" className="text-sm font-medium text-ink">Coming soon</label>
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-ink">Specifications</h3><p className="text-xs text-muted">Add any accurate label/value pairs; blank rows are ignored.</p></div><Button type="button" variant="outline" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={addSpec}>Add spec</Button></div>
            {specs.length ? specs.map((spec, index) => <div key={`spec-${index}`} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.5fr_auto]"><Input aria-label={`Specification ${index + 1} label`} placeholder="Label" value={spec.label} onChange={(event) => updateSpec(index, "label", event.target.value)} /><Input aria-label={`Specification ${index + 1} value`} placeholder="Value" value={spec.value} onChange={(event) => updateSpec(index, "value", event.target.value)} /><Button type="button" variant="ghost" size="icon" aria-label="Remove specification" onClick={() => removeSpec(index)}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button></div>) : <p className="rounded-[var(--radius-control)] border border-dashed border-line p-4 text-sm text-muted">No specifications added.</p>}
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2"><label htmlFor="product-description" className="text-sm font-medium text-ink">Description</label><textarea id="product-description" rows={4} maxLength={4000} value={description} onChange={(event) => { setDescription(event.target.value); setDirty(true); }} className="w-full rounded-[var(--radius-control)] border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-6 pb-0"><CardTitle>Photos</CardTitle><CardDescription>{mode === "create" ? "Continue to the next step to upload photos. This product stays hidden until you publish it." : "Upload real product photos. At least one photo is required before publishing."}</CardDescription></CardHeader>
        <CardContent className="p-6">
          {mode === "edit" && product ? <PhotoManager laptopId={product.id} initialPhotos={initialPhotos} onPhotosCountChange={setPhotoCount} /> : <p className="text-sm text-muted">Select <strong>Continue to photos</strong> above to add photos and stock. The product stays hidden until published. {photoCount ? `${photoCount} uploaded.` : ""}</p>}
          {mode === "edit" && product ? (
            <div className="mt-5 flex justify-end">
              <Button type="button" variant="primary" size="md" loading={saving === "publish"} disabled={saving !== null} leftIcon={<Send className="h-4 w-4" />} onClick={() => void save(true)}>{isPublished ? "Publish changes" : "Publish product"}</Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-6 pb-0"><CardTitle>Stock &amp; serial numbers</CardTitle><CardDescription>Manage branch quantities and optional serial tracking.</CardDescription></CardHeader>
        <CardContent className="p-6">{mode === "edit" && product ? <StockManager laptopId={product.id} initialStock={initialStock} initialUnits={initialUnits} /> : <p className="text-sm text-muted">Branch stock controls are available after continuing to the photos step.</p>}</CardContent>
      </Card>

      <Link href="/admin/products" className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit" })}>Back to products</Link>
    </div>
  );
}
