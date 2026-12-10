import { cn } from "@/lib/utils";

const packLabel = (size) => (size > 1 ? `Combo ${size} gói` : "Gói lẻ");
const flavorLabel = (variant) => variant.flavor || (variant.flavorCode === "MIX" ? "Mix vị" : variant.flavorCode);
const bySku = (a, b) => (a.sku < b.sku ? -1 : 1);

function Chip({ selected, soldOut, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={soldOut || undefined}
      onClick={soldOut || selected ? undefined : onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-border bg-card px-3.5 py-2 text-sm font-bold text-foreground transition-colors hover:border-[#8cc2fa] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        selected && "border-2 border-primary bg-primary/10 text-primary hover:border-primary",
        soldOut && "cursor-not-allowed opacity-45 hover:border-border"
      )}
    >
      <span className={soldOut ? "line-through" : undefined}>{children}</span>
      {soldOut ? <span className="text-[11px] font-semibold">Hết</span> : null}
    </button>
  );
}

function ChipRow({ title, label, children }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <p className="text-sm font-bold text-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

// S6-2: pick pack size and flavor; each choice is its own product, so selecting navigates to it.
export default function VariantPicker({ product, onSelect }) {
  const variants = product.variants ?? [];
  if (variants.length < 2) return null;

  const current = variants.find((variant) => variant.id === product.id) ?? variants[0];
  const packs = [...new Set(variants.map((variant) => variant.packSize))].sort((a, b) => a - b);
  const flavors = variants.filter((variant) => variant.packSize === current.packSize).sort(bySku);

  // Same flavor if it is in stock at the new pack size, else the first in-stock one (API order).
  const pickPack = (size) => {
    const options = variants.filter((variant) => variant.packSize === size);
    const target =
      options.find((variant) => variant.flavorCode === current.flavorCode && variant.inStock) ??
      options.find((variant) => variant.inStock) ??
      options[0];
    onSelect(target.id);
  };

  return (
    <div className="flex flex-col gap-4">
      {packs.length > 1 ? (
        <ChipRow title="Quy cách" label="Quy cách">
          {packs.map((size) => (
            <Chip
              key={size}
              selected={size === current.packSize}
              soldOut={!variants.some((variant) => variant.packSize === size && variant.inStock)}
              onClick={() => pickPack(size)}
            >
              {packLabel(size)}
            </Chip>
          ))}
        </ChipRow>
      ) : null}

      {flavors.length > 1 ? (
        <ChipRow title={`Vị: ${flavorLabel(current)}`} label="Vị">
          {flavors.map((variant) => (
            <Chip
              key={variant.id}
              selected={variant.id === current.id}
              soldOut={!variant.inStock}
              onClick={() => onSelect(variant.id)}
            >
              {flavorLabel(variant)}
            </Chip>
          ))}
        </ChipRow>
      ) : null}
    </div>
  );
}
