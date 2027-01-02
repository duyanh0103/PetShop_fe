import { z } from "zod";

// Mirrors backend's createProductSchema (petshop-be/src/modules/product/product.validation.js).
// SKU format (uppercase/hyphen, 3-30 chars) is a stricter client-side UX
// convention on top of the backend's more permissive "1-100 chars" rule —
// the backend doesn't forbid it, so this is safe to keep.
export const MAX_EXTRA_IMAGES = 8;

export const toPackageNumber = (value) => {
  const text = String(value ?? "").trim().replace(",", ".");
  return text === "" ? null : Number(text);
};

const packageSizeField = z
  .string()
  .trim()
  .refine((value) => {
    const number = toPackageNumber(value);
    return number === null || (Number.isFinite(number) && number > 0);
  }, "Phải lớn hơn 0");

const productSchema = z.object({
  productName: z.string().trim().min(1, "Vui lòng nhập tên sản phẩm"),
  sku: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập SKU.")
    .min(3, "SKU phải có từ 3 đến 30 ký tự.")
    .max(30, "SKU phải có từ 3 đến 30 ký tự.")
    .regex(/^[A-Z0-9_-]+$/, "Chỉ được dùng chữ hoa (A-Z), số (0-9), dấu gạch dưới (_) và gạch ngang (-)."),
  // First selected id is the primary category.
  categoryIds: z.array(z.string().uuid()).min(1, "Vui lòng chọn ít nhất 1 danh mục").max(10, "Tối đa 10 danh mục"),
  price: z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }

      if (typeof value === "string") {
        const normalized = value.replace(/,/g, "");
        const parsed = Number(normalized);
        return Number.isNaN(parsed) ? undefined : parsed;
      }

      return value;
    },
    z
      .number({ error: "Vui lòng nhập giá hợp lệ" })
      .min(0, "Giá phải lớn hơn hoặc bằng 0")
  ),
  quantity: z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }

      if (typeof value === "string") {
        const parsed = Number(value);
        return Number.isNaN(parsed) ? undefined : parsed;
      }

      return value;
    },
    z
      .number({ error: "Vui lòng nhập tồn kho hợp lệ" })
      .int("Tồn kho phải là số nguyên")
      .min(0, "Tồn kho phải lớn hơn hoặc bằng 0")
  ),
  description: z.string().trim().optional().or(z.literal("")),
  flavor: z.string().trim().max(100, "Vị tối đa 100 ký tự").optional().or(z.literal("")),
  groupName: z.string().trim().max(255, "Tên nhóm tối đa 255 ký tự").optional().or(z.literal("")),
  imageUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  images: z.array(z.string().trim().min(1)).max(MAX_EXTRA_IMAGES, `Tối đa ${MAX_EXTRA_IMAGES} ảnh phụ`).default([]),
  // Sprint 10: kept as text in the form so "0,07" can be typed; toPackageNumber() converts on submit.
  gtin: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{8,14}$/.test(value), "Mã vạch chỉ gồm 8–14 chữ số"),
  lengthCm: packageSizeField,
  widthCm: packageSizeField,
  heightCm: packageSizeField,
  weightKg: packageSizeField,
  isActive: z.boolean().default(true),
});

// Naming standard for new products (docs/01-BA-quy-chuan-ten-va-sku.md): {code}{gram}_{variant}_{pack count}.
// Edit mode keeps the loose rule because the SKU is read-only there and older SKUs predate it.
export const SKU_STANDARD = /^[A-Z0-9]+_[A-Z0-9]+_[1-9]\d*$/;
export const SKU_STANDARD_MESSAGE = "SKU phải theo mẫu MÃ+GRAM_MÃVỊ_SỐGÓI, VD: BOW70_GTD_1.";

export const createProductSchema = productSchema.extend({
  sku: productSchema.shape.sku.regex(SKU_STANDARD, SKU_STANDARD_MESSAGE),
});

export default productSchema;
