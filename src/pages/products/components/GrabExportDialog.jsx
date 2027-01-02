import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import productService from "../services/productService";
import { buildGrabZip, checkForGrab, downloadBlob, missingCsv } from "../services/grabExportService";

const LARGE_ZIP_BYTES = 60 * 1024 * 1024;
const formatSize = (bytes) => `${(bytes / 1024 / 1024).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`;

function MissingTable({ missing, onEditProduct }) {
  return (
    <div className="max-h-60 overflow-y-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-muted text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-3 py-2">SKU</th>
            <th className="px-3 py-2">Thiếu</th>
          </tr>
        </thead>
        <tbody>
          {missing.map(({ product, reasons }) => (
            <tr key={product.id} className="border-t border-border">
              <td className="px-3 py-1.5">
                <button type="button" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={() => onEditProduct(product)}>
                  {product.sku}
                </button>
              </td>
              <td className="px-3 py-1.5">{reasons.join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "Xuất file Grab": check → download photos and zip → done (docs/02-design-sprint-10-xuat-file-grab.md §4). */
export default function GrabExportDialog({ open, onOpenChange, selectedProducts = [], onEditProduct }) {
  const selectedCount = selectedProducts.length;
  // The parent mounts this dialog on open, so initial state is the opening state.
  const [scope, setScope] = useState(selectedCount > 0 ? "selected" : "all");
  const [step, setStep] = useState("check");
  const [outcome, setOutcome] = useState(null); // { scope, ready, missing } or { scope, error }
  const [activeCount, setActiveCount] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState(null);
  const [exportError, setExportError] = useState("");
  const abortRef = useRef(null);

  useEffect(() => {
    let active = true;
    const load = scope === "selected" ? Promise.resolve(selectedProducts) : productService.getAllProducts({ isActive: "true" });
    load
      .then(async (products) => {
        if (scope === "all" && active) setActiveCount(products.length);
        const checked = await checkForGrab(products);
        if (active) setOutcome({ scope, ...checked });
      })
      .catch((failure) => active && setOutcome({ scope, error: failure.response?.data?.message ?? failure.message }));
    return () => {
      active = false;
    };
  }, [scope, selectedProducts]);

  const checking = outcome?.scope !== scope;
  const check = checking || outcome.error ? null : outcome;
  const error = exportError || (checking ? "" : outcome.error ?? "");

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) abortRef.current?.abort();
    onOpenChange?.(nextOpen);
  };

  const handleExport = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    setStep("export");
    setExportError("");
    try {
      const built = await buildGrabZip(check.ready, { onProgress: setProgress, signal: controller.signal });
      if (built.exported.length > 0) downloadBlob(built.blob, built.fileName);
      setResult(built);
      setStep("done");
    } catch (failure) {
      setStep("check");
      if (failure.name !== "AbortError") setExportError(`Không tạo được file: ${failure.message}`);
    }
  };

  const ready = check?.ready ?? [];
  const missing = check?.missing ?? [];
  const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>Xuất file Grab</DialogTitle>
          <DialogDescription>Tạo file zip đúng mẫu "Thêm nhiều sản phẩm" của Grab Merchant.</DialogDescription>
        </DialogHeader>

        {step === "check" ? (
          <div className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-bold">Phạm vi</legend>
              <label className={`flex cursor-pointer items-center gap-3 rounded-xl border-[1.5px] px-3 py-2.5 text-sm font-semibold ${scope === "all" ? "border-primary bg-muted/60" : "border-border"}`}>
                <input type="radio" name="grab-scope" checked={scope === "all"} onChange={() => setScope("all")} />
                Tất cả sản phẩm đang bán{activeCount !== null ? ` (${activeCount})` : ""}
              </label>
              <label className={`flex items-center gap-3 rounded-xl border-[1.5px] px-3 py-2.5 text-sm font-semibold ${scope === "selected" ? "border-primary bg-muted/60" : "border-border"} ${selectedCount === 0 ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
                <input type="radio" name="grab-scope" checked={scope === "selected"} disabled={selectedCount === 0} onChange={() => setScope("selected")} />
                Các sản phẩm đang chọn ({selectedCount})
              </label>
            </fieldset>

            {checking ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Đang kiểm tra dữ liệu…</p>
            ) : check ? (
              <>
                <p className="flex items-center gap-2 font-bold text-success"><CheckCircle2 className="size-5" /> {ready.length} sản phẩm đủ dữ liệu</p>
                {missing.length > 0 ? (
                  <>
                    <p className="flex items-center gap-2 font-bold text-warning-text"><TriangleAlert className="size-5" /> {missing.length} sản phẩm thiếu dữ liệu — sẽ bị bỏ qua</p>
                    <MissingTable missing={missing} onEditProduct={(product) => { handleOpenChange(false); onEditProduct?.(product); }} />
                    <Button type="button" variant="outline" size="sm" onClick={() => downloadBlob(missingCsv(missing), "grab-san-pham-thieu-du-lieu.csv")}>
                      Tải danh sách thiếu (CSV)
                    </Button>
                  </>
                ) : null}
              </>
            ) : null}
            {error ? <p className="text-sm font-bold text-danger-text">{error}</p> : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Huỷ</Button>
              <Button type="button" disabled={checking || ready.length === 0} onClick={handleExport}>
                {ready.length === 0 && check && !checking ? "Chưa có sản phẩm nào đủ dữ liệu" : `Xuất ${ready.length} sản phẩm`}
              </Button>
            </DialogFooter>
          </div>
        ) : null}

        {step === "export" ? (
          <div className="space-y-3">
            <p className="font-bold">Đang tạo file…</p>
            <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Tiến độ tải ảnh" aria-valuenow={progress.done} aria-valuemin={0} aria-valuemax={progress.total}>
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
            </div>
            <p className="flex justify-between text-sm">
              <span className="text-muted-foreground">Đừng đóng trang trong lúc tải ảnh.</span>
              <b>{progress.done}/{progress.total} ảnh</b>
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => abortRef.current?.abort()}>Huỷ</Button>
            </DialogFooter>
          </div>
        ) : null}

        {step === "done" && result ? (
          <div className="space-y-3">
            {result.exported.length > 0 ? (
              <>
                <p className="flex items-center gap-2 text-lg font-bold text-success"><CheckCircle2 className="size-5" /> Đã tạo {result.fileName}</p>
                <p className="text-sm text-muted-foreground">
                  {result.exported.length} sản phẩm · {result.photoCount} ảnh · {formatSize(result.blob.size)} ·{" "}
                  <button type="button" className="font-semibold text-primary hover:underline" onClick={() => downloadBlob(result.blob, result.fileName)}>Tải lại</button>
                </p>
              </>
            ) : (
              <p className="font-bold text-danger-text">Không có sản phẩm nào tải được ảnh, chưa tạo file.</p>
            )}
            {result.blob.size > LARGE_ZIP_BYTES ? (
              <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text">File lớn, upload lên Grab có thể chậm. Nên chia nhỏ bằng "Các sản phẩm đang chọn".</p>
            ) : null}
            {result.failed.length > 0 ? (
              <>
                <p className="flex items-center gap-2 text-sm font-bold text-warning-text"><TriangleAlert className="size-4" /> {result.failed.length} sản phẩm bị bỏ qua vì không tải được ảnh</p>
                <MissingTable missing={result.failed} onEditProduct={(product) => { handleOpenChange(false); onEditProduct?.(product); }} />
              </>
            ) : null}
            <div className="rounded-xl bg-muted/60 px-4 py-3 text-sm leading-relaxed">
              <b>Tiếp theo:</b> Grab Merchant → Sản phẩm → Thao tác hàng loạt → Thêm nhiều sản phẩm → Tải lên tệp.
              <br />
              Tồn kho trên Grab mặc định 0, nhớ cập nhật sau khi upload.
            </div>
            <DialogFooter>
              <Button type="button" onClick={() => handleOpenChange(false)}>Đóng</Button>
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
