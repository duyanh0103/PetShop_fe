// Grab Merchant's bulk-upload template, served as-is from public/. Swap that file when Grab changes it.
export const GRAB_TEMPLATE_URL = "/grab/Product-Template.xlsx";

const loadExcelJS = () => import("exceljs").then((module) => module.default);

let bufferPromise = null;

// The file is ~800KB, so it is fetched once per session and re-parsed from the same bytes.
function loadTemplateBuffer() {
  bufferPromise ??= fetch(GRAB_TEMPLATE_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .catch((error) => {
      bufferPromise = null;
      throw new Error(`Không đọc được mẫu Grab (public${GRAB_TEMPLATE_URL}): ${error.message}`);
    });
  return bufferPromise;
}

/** A fresh workbook each call: the exporter writes into it. */
export async function loadGrabWorkbook() {
  const [ExcelJS, buffer] = await Promise.all([loadExcelJS(), loadTemplateBuffer()]);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  return workbook;
}

let categoriesPromise = null;

/** [{ id: "CTN-…", name: "PETS > … > Wet Cat Food", leaf: "Wet Cat Food", path: "PETS > … > Cat Food" }] */
export function loadGrabCategories() {
  categoriesPromise ??= loadGrabWorkbook()
    .then((workbook) => {
      const sheet = workbook.getWorksheet("Product Category IDs");
      if (!sheet) throw new Error('Mẫu Grab thiếu sheet "Product Category IDs".');
      const categories = [];
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const id = String(row.getCell(1).value ?? "").trim();
        const name = String(row.getCell(2).value ?? "").trim();
        if (!id.startsWith("CTN-") || !name) return;
        const parts = name.split(">").map((part) => part.trim());
        categories.push({ id, name, leaf: parts.at(-1), path: parts.slice(0, -1).join(" > ") });
      });
      return categories;
    })
    .catch((error) => {
      categoriesPromise = null;
      throw error;
    });
  return categoriesPromise;
}
