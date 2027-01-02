import { useEffect, useRef, useState } from "react";
import { Controller } from "react-hook-form";
import { ChevronLeft, ChevronRight, GripVertical, Link2, Loader2, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { imageUrl, isCloudinaryUrl } from "@/lib/image";
import uploadService, { IMAGE_ACCEPT, validateImageFile } from "@/services/uploadService";

import { MAX_EXTRA_IMAGES } from "../schemas/productSchema";

function move(list, from, to) {
  if (to < 0 || to >= list.length) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Up to 8 extra photos after the main one: upload or paste, drag (or ◀ ▶) to reorder. */
export default function ProductExtraImagesField({ control, error, disabled = false }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [pasting, setPasting] = useState(false);
  const [pasteUrl, setPasteUrl] = useState("");
  const [dragIndex, setDragIndex] = useState(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  return (
    <Controller
      control={control}
      name="images"
      render={({ field }) => {
        const images = field.value ?? [];
        const full = images.length >= MAX_EXTRA_IMAGES;
        const hasExternal = images.some((url) => !isCloudinaryUrl(url));

        const handleFile = async (file) => {
          if (!file) return;
          setUploadError("");
          const invalid = validateImageFile(file);
          if (invalid) {
            setUploadError(invalid);
            return;
          }
          const controller = new AbortController();
          abortRef.current = controller;
          setUploading(true);
          try {
            const url = await uploadService.uploadImage(file, { signal: controller.signal });
            field.onChange([...(field.value ?? []), url]);
          } catch (failure) {
            if (failure.name !== "CanceledError") setUploadError("Không tải được ảnh. Vui lòng thử lại.");
          } finally {
            setUploading(false);
            if (inputRef.current) inputRef.current.value = "";
          }
        };

        const addPasted = () => {
          const url = pasteUrl.trim();
          if (!url) return;
          field.onChange([...images, url]);
          setPasteUrl("");
          setPasting(false);
        };

        return (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-foreground">
                Ảnh phụ ({images.length}/{MAX_EXTRA_IMAGES})
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled || uploading || full}
                  title={full ? `Đã đủ ${MAX_EXTRA_IMAGES} ảnh phụ` : undefined}
                  onClick={() => setPasting((open) => !open)}
                >
                  <Link2 /> Dán link
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={disabled || uploading || full}
                  title={full ? `Đã đủ ${MAX_EXTRA_IMAGES} ảnh phụ` : undefined}
                  onClick={() => inputRef.current?.click()}
                >
                  {uploading ? <Loader2 className="animate-spin" /> : <Plus />}
                  {uploading ? "Đang tải..." : "Thêm ảnh"}
                </Button>
                <input
                  ref={inputRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="hidden"
                  tabIndex={-1}
                  onChange={(event) => handleFile(event.target.files?.[0])}
                />
              </div>
            </div>

            {pasting && !full ? (
              <div className="flex gap-2">
                <Input
                  type="text"
                  inputMode="url"
                  aria-label="Link ảnh phụ"
                  placeholder="https://..."
                  value={pasteUrl}
                  onChange={(event) => setPasteUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addPasted();
                    }
                  }}
                />
                <Button type="button" size="sm" onClick={addPasted} disabled={!pasteUrl.trim()}>
                  Thêm
                </Button>
              </div>
            ) : null}

            {images.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Ảnh phụ">
                {images.map((url, index) => {
                  const external = !isCloudinaryUrl(url);
                  return (
                    <li
                      key={`${url}-${index}`}
                      className="flex flex-col items-center gap-1"
                      draggable={!disabled}
                      onDragStart={() => setDragIndex(index)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) field.onChange(move(images, dragIndex, index));
                        setDragIndex(null);
                      }}
                      onDragEnd={() => setDragIndex(null)}
                    >
                      <div
                        className={`relative size-[72px] cursor-grab overflow-hidden rounded-lg border-[1.5px] bg-tile ${
                          external ? "border-warning-border" : "border-border"
                        } ${dragIndex === index ? "opacity-40" : ""}`}
                      >
                        <img src={imageUrl(url, 160)} alt={`Ảnh phụ ${index + 1}`} className="h-full w-full object-cover" />
                        <GripVertical className="absolute left-0.5 top-0.5 size-4 text-white drop-shadow" aria-hidden="true" />
                        <button
                          type="button"
                          className="absolute right-1 top-1 flex size-[22px] items-center justify-center rounded-full bg-foreground/75 text-white"
                          aria-label={`Xoá ảnh phụ ${index + 1}`}
                          disabled={disabled}
                          onClick={() => field.onChange(images.filter((_, i) => i !== index))}
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="flex h-7 w-8 items-center justify-center rounded-md border border-border disabled:opacity-40"
                          aria-label={`Chuyển ảnh ${index + 1} sang trái`}
                          disabled={disabled || index === 0}
                          onClick={() => field.onChange(move(images, index, index - 1))}
                        >
                          <ChevronLeft className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          className="flex h-7 w-8 items-center justify-center rounded-md border border-border disabled:opacity-40"
                          aria-label={`Chuyển ảnh ${index + 1} sang phải`}
                          disabled={disabled || index === images.length - 1}
                          onClick={() => field.onChange(move(images, index, index + 1))}
                        >
                          <ChevronRight className="size-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            <p className="text-[13px] text-muted-foreground">
              Tối đa {MAX_EXTRA_IMAGES} ảnh phụ. Ảnh đầu tiên trên Grab luôn là ảnh chính.
            </p>
            {hasExternal ? (
              <p className="text-[13px] font-bold text-warning-text">
                Ảnh viền vàng là link ngoài — có thể không xuất được sang Grab.
              </p>
            ) : null}
            {uploadError || error?.message ? (
              <p className="text-[13px] font-bold text-danger-text">{uploadError || error?.message}</p>
            ) : null}
          </div>
        );
      }}
    />
  );
}
