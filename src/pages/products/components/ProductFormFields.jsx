import { Controller, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ImageUrlField from "@/components/common/ImageUrlField";

import { SKU_STANDARD } from "../schemas/productSchema";
import ProductExtraImagesField from "./ProductExtraImagesField";
import ProductPackagingFields from "./ProductPackagingFields";

function FieldError({ message }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-destructive">{message}</p>;
}

function FormLabel({ children, htmlFor, required = false }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
      {children}
      {required ? <span className="ml-1 text-destructive">*</span> : null}
    </label>
  );
}

function PriceField({ control, disabled, error }) {
  const parsePrice = (value) => {
    const cleaned = value.replace(/[^\d]/g, "");

    if (!cleaned) return "";

    return parseInt(cleaned, 10);
  };

  const formatPrice = (value) => {
    if (value === "" || value == null) return "";

    return new Intl.NumberFormat("vi-VN").format(value);
  };

  return (
    <Controller
      control={control}
      name="price"
      render={({ field }) => (
        <div className="space-y-2">
          <FormLabel htmlFor="product-price" required>
            Giá
          </FormLabel>
          <Input
            id="product-price"
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={formatPrice(field.value)}
            onChange={(event) => field.onChange(parsePrice(event.target.value))}
            onBlur={field.onBlur}
            disabled={disabled}
          />
          <FieldError message={error?.message} />
        </div>
      )}
    />
  );
}

export default function ProductFormFields({
  control,
  register,
  errors,
  categories = [],
  disabled = false,
  isEditMode = false,
}) {
  const sku = String(useWatch({ control, name: "sku" }) ?? "").trim().toUpperCase();
  const groupCode = SKU_STANDARD.test(sku) ? sku.split("_")[0] : null;
  const isCombo = Boolean(groupCode) && Number(sku.split("_")[2]) > 1;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <FormLabel htmlFor="product-name" required>
            Tên sản phẩm
          </FormLabel>
          <Input
            id="product-name"
            type="text"
            placeholder="Nhập tên sản phẩm"
            disabled={disabled}
            aria-invalid={Boolean(errors.productName)}
            {...register("productName")}
          />
          <FieldError message={errors.productName?.message} />
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <FormLabel htmlFor="product-sku" required>
              SKU
            </FormLabel>
            {groupCode ? <span className="text-xs text-muted-foreground">Nhóm: {groupCode}</span> : null}
          </div>
          <Input
            id="product-sku"
            type="text"
            placeholder="VD: BOW70_GTD_1"
            disabled={disabled || isEditMode}
            readOnly={isEditMode}
            aria-invalid={Boolean(errors.sku)}
            aria-describedby="product-sku-hint"
            {...register("sku")}
          />
          {!isEditMode && (
            <p id="product-sku-hint" className="text-xs text-muted-foreground">
              Mã dòng + gram _ chữ đầu mỗi thành phần (MIX nếu trộn vị) _ số gói.
            </p>
          )}
          <FieldError message={errors.sku?.message} />
        </div>

        <div className="space-y-2">
          <FormLabel htmlFor="product-flavor">Vị</FormLabel>
          <Input
            id="product-flavor"
            type="text"
            placeholder="VD: Cá ngừ & Dứa"
            disabled={disabled}
            aria-invalid={Boolean(errors.flavor)}
            aria-describedby="product-flavor-hint"
            {...register("flavor")}
          />
          <p id="product-flavor-hint" className="text-xs text-muted-foreground">
            Hiện trên nút chọn vị.
          </p>
          <FieldError message={errors.flavor?.message} />
        </div>

        <div className="space-y-2">
          <FormLabel htmlFor="product-group-name">Tên nhóm</FormLabel>
          <Input
            id="product-group-name"
            type="text"
            placeholder="VD: Pate Snappy Tom trái cây cho mèo - 70g"
            disabled={disabled}
            aria-invalid={Boolean(errors.groupName)}
            aria-describedby="product-group-name-hint"
            {...register("groupName")}
          />
          <p id="product-group-name-hint" className="text-xs text-muted-foreground">
            Các SKU cùng nhóm nên dùng chung tên nhóm.
          </p>
          <FieldError message={errors.groupName?.message} />
        </div>

        <Controller
          control={control}
          name="categoryIds"
          render={({ field }) => {
            const selected = field.value ?? [];
            const toggle = (id) =>
              field.onChange(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
            const groups = [
              { label: "Danh mục", items: categories.filter((option) => option.type !== "BRAND") },
              { label: "Thương hiệu", items: categories.filter((option) => option.type === "BRAND") },
            ].filter((group) => group.items.length > 0);

            return (
              <div className="space-y-2 lg:col-span-2">
                <FormLabel required>Danh mục / thương hiệu</FormLabel>
                <div className="space-y-3 rounded-lg border border-border p-3">
                  {groups.map((group) => (
                    <div key={group.label}>
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">{group.label}</p>
                      <div className="flex flex-wrap gap-x-5 gap-y-2">
                        {group.items.map((option) => (
                          <label key={option.id} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={selected.includes(option.id)}
                              onChange={() => toggle(option.id)}
                              disabled={disabled}
                            />
                            {option.name}
                            {selected[0] === option.id && selected.length > 1 ? (
                              <span className="text-xs text-slate-400">(chính)</span>
                            ) : null}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <FieldError message={errors.categoryIds?.message} />
              </div>
            );
          }}
        />

        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <div className="space-y-2">
              <FormLabel htmlFor="product-status">Trạng thái</FormLabel>
              <Select
                value={field.value ? "true" : "false"}
                onValueChange={(value) => field.onChange(value === "true")}
                disabled={disabled}
              >
                <SelectTrigger id="product-status" className="h-10 w-full">
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Hoạt động</SelectItem>
                  <SelectItem value="false">Ngừng hoạt động</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        />

        <PriceField
          control={control}
          disabled={disabled}
          error={errors.price}
        />

        <div className="space-y-2">
          <FormLabel htmlFor="product-quantity" required>
            Tồn kho
          </FormLabel>
          <Input
            id="product-quantity"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            disabled={disabled}
            aria-invalid={Boolean(errors.quantity)}
            {...register("quantity", {
              setValueAs: (value) => {
                if (value === "" || value === null || value === undefined) {
                  return "";
                }

                const parsed = Number(value);
                return Number.isNaN(parsed) ? "" : parsed;
              },
            })}
          />
          {isCombo ? (
            <p className="text-xs text-muted-foreground">
              Combo: khi nhóm có gói lẻ (…_1), tồn tính từ các gói lẻ và ô này không được dùng.
            </p>
          ) : null}
          <FieldError message={errors.quantity?.message} />
        </div>

        <div className="lg:col-span-2">
          <ImageUrlField
            control={control}
            id="product-image-url"
            label="Ảnh sản phẩm"
            error={errors.imageUrl}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="space-y-2">
        <FormLabel htmlFor="product-description">Mô tả</FormLabel>
        <textarea
          id="product-description"
          rows={5}
          placeholder="Nhập mô tả ngắn cho sản phẩm"
          disabled={disabled}
          aria-invalid={Boolean(errors.description)}
          className="flex min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
          {...register("description")}
        />
        <FieldError message={errors.description?.message} />
      </div>

      <div className="h-[1.5px] bg-border" />

      <ProductExtraImagesField control={control} error={errors.images} disabled={disabled} />

      <ProductPackagingFields control={control} register={register} errors={errors} disabled={disabled} />
    </div>
  );
}
