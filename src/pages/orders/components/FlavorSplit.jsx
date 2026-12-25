import { useState } from "react";

import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/format";
import adminService from "@/services/adminService";

const packSize = (sku) => Number(/_(\d+)$/.exec(sku)?.[1] ?? 1);

// S7-3: staff split a mix combo line into flavors. Stock is checked again by the API.
export default function FlavorSplit({ orderId, item, editable, onSaved }) {
  const { toast } = useToast();
  const held = Object.fromEntries(item.flavors.map((flavor) => [flavor.productId, flavor.quantity]));
  const [counts, setCounts] = useState(held);
  const [saving, setSaving] = useState(false);

  const need = packSize(item.sku) * item.quantity;
  const total = Object.values(counts).reduce((sum, value) => sum + (Number(value) || 0), 0);
  // What this line already holds goes back into stock if lowered, so it counts as available.
  const maxFor = (option) => option.stock + (held[option.productId] ?? 0);
  const over = item.flavorOptions.some((option) => (Number(counts[option.productId]) || 0) > maxFor(option));
  const canSave = editable && !saving && total === need && !over;

  const save = async () => {
    setSaving(true);

    try {
      await adminService.saveOrderFlavors(
        orderId,
        item.id,
        item.flavorOptions.map((option) => ({
          productId: option.productId,
          quantity: Number(counts[option.productId]) || 0,
        }))
      );
      toast({ title: "Đã lưu bảng chia vị." });
      onSaved();
    } catch (err) {
      toast({
        title: "Không lưu được bảng chia vị.",
        description: err.response?.data?.message ?? "Vui lòng thử lại.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 space-y-3 rounded-lg bg-muted/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {item.needsFlavorSplit ? (
          <StatusBadge tone="pending">Cần chia vị</StatusBadge>
        ) : (
          <span className="text-xs text-muted-foreground">Đã chia lúc {formatDateTime(item.flavorsConfirmedAt)}</span>
        )}
        <span className={total === need ? "font-medium" : "font-medium text-destructive"} aria-live="polite">
          Còn phải chia: {need - total} / {need}
        </span>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {item.flavorOptions.map((option) => {
          const value = counts[option.productId] ?? 0;
          const tooMany = (Number(value) || 0) > maxFor(option);

          return (
            <li key={option.productId} className="flex items-center justify-between gap-2">
              <label htmlFor={`flavor-${item.id}-${option.productId}`} className="min-w-0">
                <span className="block truncate">{option.flavorName}</span>
                <span className={tooMany ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                  Tồn {option.stock}
                  {held[option.productId] ? ` · đã giữ ${held[option.productId]}` : ""}
                  {option.isActive ? "" : " · ngừng bán"}
                </span>
              </label>
              <Input
                id={`flavor-${item.id}-${option.productId}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={maxFor(option)}
                value={value}
                disabled={!editable}
                aria-invalid={tooMany}
                onChange={(event) => setCounts((prev) => ({ ...prev, [option.productId]: event.target.value }))}
                className="h-9 w-20 text-right"
              />
            </li>
          );
        })}
      </ul>

      {editable ? (
        <div className="flex justify-end">
          <Button size="sm" disabled={!canSave} onClick={save}>
            {saving ? "Đang lưu..." : "Lưu chia vị"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
