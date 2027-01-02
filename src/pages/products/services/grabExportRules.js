// Pure rules for one Grab row per PetShop SKU (docs/01-BA-sprint-10-xuat-file-grab.md).
// No DOM here so it can be checked in Node.

export const MAX_GRAB_PHOTOS = 9;
const MAX_DESCRIPTION = 2000;
const SIZE_LABELS = { lengthCm: "Dài", widthCm: "Rộng", heightCm: "Cao", weightKg: "Cân nặng" };

/** Pack count from the SKU's last segment (BOW70_MIX_12 → 12); 1 when the SKU has no count. */
export function packSizeOf(sku) {
  const last = String(sku ?? "").split("_").at(-1);
  return /^[1-9]\d*$/.test(last) ? Number(last) : 1;
}

// Grab rejects every variation type for cat food, so combos go up as their own product named with the pack.
export function grabName(product) {
  const pack = packSizeOf(product.sku);
  if (pack <= 1 || new RegExp(`\\b${pack}\\s*gói`, "i").test(product.name)) return product.name;
  return `${product.name} (Combo ${pack} gói)`;
}

const categoriesOf = (product) => product.categories ?? [];

/** Primary category = the API's `category` (first CATEGORY by sortOrder), with its Grab id. */
export function primaryCategoryOf(product) {
  const primaryId = product.category?.id;
  return categoriesOf(product).find((category) => category.id === primaryId) ?? null;
}

export function brandOf(product) {
  return categoriesOf(product).find((category) => category.type === "BRAND") ?? null;
}

export function photoUrlsOf(product) {
  return [product.imageUrl, ...(product.images ?? [])].filter(Boolean).slice(0, MAX_GRAB_PHOTOS);
}

/**
 * Why a product cannot go to Grab yet, in the order the dialog lists them.
 * grabCategoryIds: ids in the current Grab template, to catch a stale mapping.
 */
export function missingReasons(product, grabCategoryIds) {
  const reasons = [];
  if (photoUrlsOf(product).length === 0) reasons.push("Chưa có ảnh");

  const primary = primaryCategoryOf(product);
  if (!primary) reasons.push("Chưa có danh mục");
  else if (!primary.grabCategoryId) reasons.push(`Danh mục "${primary.name}" chưa ghép Grab`);
  else if (grabCategoryIds && !grabCategoryIds.has(primary.grabCategoryId)) {
    reasons.push(`Danh mục "${primary.name}" ghép mã Grab cũ (${primary.grabCategoryId})`);
  }

  const missingSizes = Object.keys(SIZE_LABELS).filter((key) => !(Number(product[key]) > 0));
  if (missingSizes.length > 0) reasons.push(`Thiếu ${missingSizes.map((key) => SIZE_LABELS[key]).join(", ")}`);

  if (!(Number(product.price) > 0)) reasons.push("Giá = 0");
  return reasons;
}

export function grabDescription(product) {
  const description = String(product.description ?? "").trim() || grabName(product);
  const brand = brandOf(product);
  const lines = [];
  if (brand?.origin) lines.push(`Xuất xứ: ${brand.origin}`);
  if (brand?.responsibleName) {
    lines.push(`Đơn vị chịu trách nhiệm: ${[brand.responsibleName, brand.responsibleAddress].filter(Boolean).join(", ")}`);
  }
  const withBrand = lines.length > 0 ? `${description}\n\n${lines.join("\n")}` : description;
  return (withBrand.length <= MAX_DESCRIPTION ? withBrand : description).slice(0, MAX_DESCRIPTION);
}

/** Barcode only when it is one plain 8–14 digit code. */
export function grabGtin(product) {
  const gtin = String(product.gtin ?? "").trim();
  return /^\d{8,14}$/.test(gtin) ? gtin : null;
}

/** Photo file names inside the zip's images/ folder: SKU_1.jpg, SKU_2.jpg… (no spaces, commas or accents). */
export function photoNamesOf(product) {
  const base = String(product.sku).replace(/[^A-Za-z0-9_-]/g, "_");
  return photoUrlsOf(product).map((_, index) => `${base}_${index + 1}.jpg`);
}

/**
 * The 24 cells of the template's Products sheet (columns A–X) for one product.
 * IDs are written as values: Grab reads column B, and formulas saved by exceljs have no cached result.
 */
export function buildGrabRow(product, grabCategory, photoNames) {
  return [
    grabCategory.name, // A Category Name
    grabCategory.id, // B Category Tree Node ID
    grabName(product), // C Product Name
    grabDescription(product), // D Product Description
    product.sku, // E Parent SKU Number
    product.sku, // F Product External ID (one product per SKU, no variations)
    null, null, null, null, null, null, null, null, // G–N variations: not used
    photoNames.join(","), // O Product Photos
    null, // P Product Video
    Number(product.lengthCm), // Q Length (cm)
    Number(product.widthCm), // R Width (cm)
    Number(product.heightCm), // S Height (cm)
    Number(product.weightKg), // T Weight (kg)
    Math.round(Number(product.price)), // U Item Price
    product.sku, // V Item SKU
    grabGtin(product), // W Item GTIN
    photoNames[0], // X Item Photo
  ];
}
