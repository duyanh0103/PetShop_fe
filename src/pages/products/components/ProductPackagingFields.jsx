import { useState } from "react";
import { useWatch } from "react-hook-form";
import { ChevronDown } from "lucide-react";

import { Input } from "@/components/ui/input";

const SIZE_FIELDS = [
  { name: "lengthCm", label: "Dài (cm)" },
  { name: "widthCm", label: "Rộng (cm)" },
  { name: "heightCm", label: "Cao (cm)" },
  { name: "weightKg", label: "Cân nặng (kg)" },
];

/** Barcode and packed size/weight: optional here, required only by the Grab export. */
export default function ProductPackagingFields({ control, register, errors, disabled = false }) {
  const values = useWatch({ control, name: ["gtin", ...SIZE_FIELDS.map((field) => field.name)] });
  const empty = values.every((value) => !String(value ?? "").trim());
  const hasError = ["gtin", ...SIZE_FIELDS.map((field) => field.name)].some((name) => errors[name]);
  // Open when something is filled in; the user's own toggle wins after that.
  const [toggled, setToggled] = useState(null);
  const open = hasError || (toggled ?? !empty);

  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-border">
      <button
        type="button"
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 bg-muted/40 px-3.5 py-3 text-left"
        aria-expanded={open}
        aria-controls="product-packaging"
        onClick={() => setToggled(!open)}
      >
        <span className="flex-1 whitespace-nowrap text-sm font-bold text-foreground">
          Đóng gói &amp; mã vạch
          {!open && empty ? <span className="ml-2 text-xs font-semibold text-muted-foreground">· chưa nhập</span> : null}
        </span>
        <span className="order-last w-full text-xs text-muted-foreground sm:order-none sm:w-auto">Dùng khi xuất sang sàn (Grab)</span>
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open ? (
        <div id="product-packaging" className="space-y-4 p-3.5">
          <div className="space-y-2">
            <label htmlFor="product-gtin" className="text-sm font-medium text-foreground">
              Mã vạch (EAN/UPC)
            </label>
            <Input
              id="product-gtin"
              type="text"
              inputMode="numeric"
              maxLength={14}
              placeholder="VD: 6976632562091"
              disabled={disabled}
              aria-invalid={Boolean(errors.gtin)}
              {...register("gtin")}
            />
            {errors.gtin ? <p className="text-sm text-destructive">{errors.gtin.message}</p> : null}
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {SIZE_FIELDS.map(({ name, label }) => (
              <div key={name} className="space-y-2">
                <label htmlFor={`product-${name}`} className="text-sm font-medium text-foreground">
                  {label}
                </label>
                <Input
                  id={`product-${name}`}
                  type="text"
                  inputMode="decimal"
                  disabled={disabled}
                  aria-invalid={Boolean(errors[name])}
                  {...register(name)}
                />
                {errors[name] ? <p className="text-sm text-destructive">{errors[name].message}</p> : null}
              </div>
            ))}
          </div>
          <p className="text-[13px] text-muted-foreground">Kích thước và cân nặng của gói hàng sau khi đóng gói.</p>
        </div>
      ) : null}
    </div>
  );
}
