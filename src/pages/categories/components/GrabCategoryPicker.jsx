import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { loadGrabCategories } from "@/lib/grabTemplate";

const MAX_RESULTS = 50;

/** Search-and-pick over the Grab template's category list; the form stores only the CTN id. */
export default function GrabCategoryPicker({ id, value, onChange, disabled = false, error }) {
  const [categories, setCategories] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const boxRef = useRef(null);

  // Load as soon as there is a saved id to name, otherwise on first open.
  useEffect(() => {
    if (categories || (!value && !open)) return;
    let active = true;
    loadGrabCategories()
      .then((list) => active && setCategories(list))
      .catch((failure) => active && setLoadError(failure.message));
    return () => {
      active = false;
    };
  }, [categories, value, open]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (!boxRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const selected = categories?.find((category) => category.id === value);
  const stale = Boolean(value && categories && !selected);

  const results = useMemo(() => {
    if (!categories) return [];
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return categories
      .filter((category) => showAll || category.name.startsWith("PETS"))
      .filter((category) => words.every((word) => category.name.toLowerCase().includes(word)))
      .slice(0, MAX_RESULTS);
  }, [categories, query, showAll]);

  return (
    <div ref={boxRef} className="relative space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        Danh mục Grab
      </label>
      <div className="flex gap-2">
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="flex min-h-10 flex-1 items-center gap-2 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-left text-sm disabled:opacity-50"
        >
          <span className="min-w-0 flex-1">
            {selected ? (
              <>
                <span className="font-semibold">{selected.leaf}</span>{" "}
                <span className="text-muted-foreground">— {selected.path}</span>
              </>
            ) : value && !categories && !loadError ? (
              <span className="text-muted-foreground">Đang tải danh mục Grab…</span>
            ) : (
              <span className="text-muted-foreground">Chưa ghép</span>
            )}
          </span>
          <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
        </button>
        {value ? (
          <button
            type="button"
            disabled={disabled}
            className="flex size-10 items-center justify-center rounded-lg border border-input text-muted-foreground"
            aria-label="Bỏ ghép danh mục Grab"
            onClick={() => onChange("")}
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="absolute inset-x-0 top-full z-50 mt-1 rounded-xl border border-input bg-popover p-1.5 shadow-lg">
          <Input
            autoFocus
            aria-label="Tìm danh mục Grab"
            placeholder="Gõ để tìm, VD: cat food"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div role="listbox" className="mt-1.5 max-h-64 overflow-y-auto">
            {!categories && !loadError ? (
              <p className="flex items-center gap-2 px-2.5 py-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Đang tải danh mục Grab…
              </p>
            ) : null}
            {results.map((category) => (
              <button
                key={category.id}
                type="button"
                role="option"
                aria-selected={category.id === value}
                onClick={() => {
                  onChange(category.id);
                  setOpen(false);
                }}
                className={`block w-full rounded-lg px-2.5 py-2 text-left hover:bg-muted ${category.id === value ? "bg-muted" : ""}`}
              >
                <span className="block text-sm font-semibold">{category.leaf}</span>
                <span className="block text-xs text-muted-foreground">{category.path}</span>
              </button>
            ))}
            {categories && results.length === 0 ? (
              <p className="px-2.5 py-2 text-sm text-muted-foreground">Không có danh mục khớp.</p>
            ) : null}
          </div>
          <label className="mt-1.5 flex items-center gap-2 border-t border-border px-2.5 pt-2 text-xs font-semibold">
            <input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} />
            Hiện tất cả danh mục (không chỉ PETS)
          </label>
        </div>
      ) : null}

      <p className="text-[13px] text-muted-foreground">Chọn danh mục tương ứng trên Grab Merchant.</p>
      {stale ? (
        <p className="text-sm text-destructive">Mã {value} không còn trong mẫu Grab — chọn lại</p>
      ) : null}
      {loadError ? <p className="text-sm text-destructive">{loadError}</p> : null}
      {error?.message ? <p className="text-sm text-destructive">{error.message}</p> : null}
    </div>
  );
}
