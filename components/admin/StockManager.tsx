"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus } from "lucide-react";
import { Badge, Button, Input, Select, useToast } from "@/components/ui";
import {
  addLaptopUnitAction,
  markUnitSoldAction,
  updateStockQuantityAction,
} from "@/app/admin/laptop-actions";
import type { AdminStockRow, AdminUnitRow } from "@/lib/data/admin-laptops";

export interface StockManagerProps {
  laptopId: string;
  initialStock: AdminStockRow[];
  initialUnits: AdminUnitRow[];
}

export function StockManager({
  laptopId,
  initialStock,
  initialUnits,
}: StockManagerProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [prevStock, setPrevStock] = React.useState(initialStock);
  const [prevUnits, setPrevUnits] = React.useState(initialUnits);
  const [stockRows, setStockRows] = React.useState<AdminStockRow[]>(initialStock);
  const [units, setUnits] = React.useState<AdminUnitRow[]>(initialUnits);
  const [savingBranchId, setSavingBranchId] = React.useState<string | null>(null);
  const [sellingUnitId, setSellingUnitId] = React.useState<string | null>(null);

  // Add serial unit form state
  const [unitBranchId, setUnitBranchId] = React.useState(
    initialStock[0]?.branchId ?? ""
  );
  const [serialNo, setSerialNo] = React.useState("");
  const [warrantyUntil, setWarrantyUntil] = React.useState("");
  const [unitError, setUnitError] = React.useState<string | null>(null);
  const [addingUnit, setAddingUnit] = React.useState(false);

  if (initialStock !== prevStock) {
    setPrevStock(initialStock);
    setStockRows(initialStock);
  }
  if (initialUnits !== prevUnits) {
    setPrevUnits(initialUnits);
    setUnits(initialUnits);
  }

  const handleSaveQty = async (branchId: string, quantity: number) => {
    setSavingBranchId(branchId);
    const res = await updateStockQuantityAction({
      laptopId,
      branchId,
      quantity,
    });
    setSavingBranchId(null);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not save stock",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    toast({ variant: "accent", title: "Stock quantity updated" });
    router.refresh();
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnitError(null);
    setAddingUnit(true);

    const res = await addLaptopUnitAction({
      laptopId,
      branchId: unitBranchId,
      serialNo,
      warrantyUntil,
    });
    setAddingUnit(false);

    if (!res.ok) {
      setUnitError(res.error ?? "Could not add serial unit.");
      return;
    }

    setSerialNo("");
    setWarrantyUntil("");
    toast({ variant: "accent", title: "Serial unit added" });
    router.refresh();
  };

  const handleMarkSold = async (unitId: string) => {
    setSellingUnitId(unitId);
    const res = await markUnitSoldAction(unitId);
    setSellingUnitId(null);

    if (!res.ok || !res.data) {
      toast({
        variant: "error",
        title: "Could not mark sold",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    toast({
      variant: "accent",
      title: "Unit marked sold",
      description: `Branch quantity is now ${res.data.newQuantity}.`,
    });
    router.refresh();
  };

  if (stockRows.length === 0) {
    return (
      <p className="text-sm text-muted">
        Add at least one branch before managing stock quantities or serial
        numbers.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Quantities per branch */}
      <div>
        <h3 className="text-sm font-semibold text-ink">Quantity per branch</h3>
        <div className="mt-3 flex flex-col gap-3">
          {stockRows.map((row) => (
            <div
              key={row.branchId}
              className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-line bg-bg p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-sm font-medium text-ink">
                {row.branchName}
              </span>
              <div className="flex items-center gap-2">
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
                    setStockRows((prev) =>
                      prev.map((item) =>
                        item.branchId === row.branchId
                          ? { ...item, quantity: nextVal }
                          : item
                      )
                    );
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10"
                  loading={savingBranchId === row.branchId}
                  onClick={() => void handleSaveQty(row.branchId, row.quantity)}
                >
                  Save
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add serial unit */}
      <div className="border-t border-line pt-6">
        <h3 className="text-sm font-semibold text-ink">Serial numbers</h3>
        <form
          onSubmit={handleAddUnit}
          className="mt-3 grid grid-cols-1 gap-3 rounded-[var(--radius-control)] border border-line bg-bg p-4 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-4">
            <Input
              label="Serial number"
              placeholder="e.g. SN-ABC12345"
              required
              value={serialNo}
              onChange={(e) => setSerialNo(e.target.value)}
              error={unitError ?? undefined}
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              label="Branch"
              value={unitBranchId}
              onChange={(e) => setUnitBranchId(e.target.value)}
              options={stockRows.map((b) => ({
                value: b.branchId,
                label: b.branchName,
              }))}
            />
          </div>
          <div className="sm:col-span-3">
            <Input
              label="Warranty until"
              type="date"
              value={warrantyUntil}
              onChange={(e) => setWarrantyUntil(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              loading={addingUnit}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add
            </Button>
          </div>
        </form>

        {/* Units table */}
        {units.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-[var(--radius-control)] border border-line bg-surface">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-line bg-[#F6F5F1] text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5">Serial No</th>
                  <th className="px-4 py-2.5">Branch</th>
                  <th className="px-4 py-2.5">Warranty until</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {units.map((unit) => {
                  const isSold = Boolean(unit.sold_at);
                  return (
                    <tr key={unit.id}>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-ink">
                        {unit.serial_no}
                      </td>
                      <td className="px-4 py-3 text-muted">{unit.branchName}</td>
                      <td className="px-4 py-3 text-muted">
                        {unit.warranty_until ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={isSold ? "neutral" : "accent"}
                          size="sm"
                          dot
                        >
                          {isSold ? "Sold" : "Available"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSold ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Done
                          </span>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            loading={sellingUnitId === unit.id}
                            onClick={() => void handleMarkSold(unit.id)}
                          >
                            Mark sold
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-xs text-muted">
            No serial units recorded yet for this laptop.
          </p>
        )}
      </div>
    </div>
  );
}
