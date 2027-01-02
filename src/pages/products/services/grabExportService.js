import { grabImageUrl, isCloudinaryUrl } from "@/lib/image";
import { loadGrabCategories, loadGrabWorkbook } from "@/lib/grabTemplate";

import { buildGrabRow, missingReasons, photoNamesOf, photoUrlsOf, primaryCategoryOf } from "./grabExportRules";

const loadJSZip = () => import("jszip").then((module) => module.default);

const ZIP_FOLDER = "Cuc Meow Grab";
const FIRST_DATA_ROW = 4; // rows 1–3 of the Products sheet are Grab's headers
const PARALLEL_DOWNLOADS = 4;
const GRAB_SIZE = 750;

/** Splits products into ready / missing data (the dialog's step 1). */
export async function checkForGrab(products) {
  const grabCategories = await loadGrabCategories();
  const grabIds = new Set(grabCategories.map((category) => category.id));
  const ready = [];
  const missing = [];
  products.forEach((product) => {
    const reasons = missingReasons(product, grabIds);
    if (reasons.length === 0) ready.push(product);
    else missing.push({ product, reasons });
  });
  return { ready, missing };
}

// Pasted links are not Cloudinary: redraw them as a white-padded 750×750 JPG (fails if the host blocks CORS).
async function toGrabJpeg(blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = GRAB_SIZE;
  canvas.height = GRAB_SIZE;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, GRAB_SIZE, GRAB_SIZE);
  const scale = Math.min(GRAB_SIZE / bitmap.width, GRAB_SIZE / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  context.drawImage(bitmap, (GRAB_SIZE - width) / 2, (GRAB_SIZE - height) / 2, width, height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((jpeg) => (jpeg ? resolve(jpeg) : reject(new Error("canvas"))), "image/jpeg", 0.85)
  );
}

async function downloadPhoto(url, signal) {
  const cloudinary = isCloudinaryUrl(url);
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(cloudinary ? grabImageUrl(url) : url, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      return cloudinary ? blob : await toGrabJpeg(blob);
    } catch (error) {
      if (signal?.aborted || attempt >= 2) throw error;
    }
  }
}

// Runs jobs with at most `limit` in flight.
async function runPool(jobs, limit) {
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next];
      next += 1;
      await job();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
}

/**
 * Builds the zip for Grab Merchant's "Thêm nhiều sản phẩm": the template with one row per ready
 * product, plus images/. A product whose photo will not download is skipped, not fatal.
 */
export async function buildGrabZip(products, { onProgress, signal } = {}) {
  const [JSZip, workbook, grabCategories] = await Promise.all([loadJSZip(), loadGrabWorkbook(), loadGrabCategories()]);
  const grabById = new Map(grabCategories.map((category) => [category.id, category]));

  const photos = new Map(); // product id → Blob[] in order
  const failed = [];
  const jobs = [];
  const totalPhotos = products.reduce((sum, product) => sum + photoUrlsOf(product).length, 0);
  let donePhotos = 0;
  onProgress?.({ done: 0, total: totalPhotos });

  products.forEach((product) => {
    const blobs = [];
    photos.set(product.id, blobs);
    photoUrlsOf(product).forEach((url, index) => {
      jobs.push(async () => {
        if (signal?.aborted || blobs.failed) return;
        try {
          blobs[index] = await downloadPhoto(url, signal);
        } catch (error) {
          if (signal?.aborted) return;
          if (!blobs.failed) failed.push({ product, reasons: [`Không tải được ảnh ${index + 1} (${error.message})`] });
          blobs.failed = true;
        } finally {
          donePhotos += 1;
          onProgress?.({ done: donePhotos, total: totalPhotos });
        }
      });
    });
  });

  await runPool(jobs, PARALLEL_DOWNLOADS);
  if (signal?.aborted) throw new DOMException("Đã huỷ", "AbortError");

  const exported = products.filter((product) => !photos.get(product.id).failed);
  const sheet = workbook.getWorksheet("Products");
  const zip = new JSZip();
  const folder = zip.folder(ZIP_FOLDER);
  const images = folder.folder("images");
  let photoCount = 0;

  exported.forEach((product, index) => {
    const names = photoNamesOf(product);
    names.forEach((name, photoIndex) => images.file(name, photos.get(product.id)[photoIndex]));
    photoCount += names.length;
    const grabCategory = grabById.get(primaryCategoryOf(product).grabCategoryId);
    const row = sheet.getRow(FIRST_DATA_ROW + index);
    buildGrabRow(product, grabCategory, names).forEach((value, column) => {
      row.getCell(column + 1).value = value;
    });
  });

  // exceljs duplicates the template's dropdown ranges on save; a machine-filled file does not need them.
  sheet.dataValidations.model = {};
  folder.file("Product-Template.xlsx", await workbook.xlsx.writeBuffer());

  const blob = await zip.generateAsync({ type: "blob" });
  // sv-SE gives YYYY-MM-DD; Vietnam time, not UTC (which is still yesterday before 7am).
  const stamp = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).replaceAll("-", "");
  return { blob, fileName: `CucMeow_Grab_${stamp}.zip`, exported, failed, photoCount };
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Give the browser time to start the download before the URL goes away.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const BOM = String.fromCharCode(0xfeff);

/** Missing-data list as CSV (UTF-8 BOM so Excel shows Vietnamese correctly). */
export function missingCsv(missing) {
  const escape = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const lines = [["SKU", "Tên sản phẩm", "Thiếu"], ...missing.map(({ product, reasons }) => [product.sku, product.name, reasons.join("; ")])];
  const csv = lines.map((line) => line.map(escape).join(",")).join("\r\n");
  return new Blob([BOM + csv], { type: "text/csv;charset=utf-8" });
}
