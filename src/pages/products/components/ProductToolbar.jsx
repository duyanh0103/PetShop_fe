import { Download, Package, Plus, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const statusOptions = [
  { label: "Tất cả trạng thái", value: "all" },
  { label: "Hoạt động", value: "true" },
  { label: "Ngừng hoạt động", value: "false" },
];

export default function ProductToolbar({
  search = "",
  category = "all",
  status = "all",
  categories = [],
  onSearchChange,
  onCategoryChange,
  onStatusChange,
  onAddProduct,
  onImport,
  onExport,
  exporting = false,
  onGrabExport,
  selectedCount = 0,
  onClearSelection,
}) {
  return (
    <section className="rounded-xl border border-border/60 bg-background/95 p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Sản phẩm
          </h2>
          <p className="text-sm text-muted-foreground">
            Quản lý tất cả sản phẩm trong cửa hàng của bạn
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start lg:self-auto">
          <Button type="button" variant="outline" onClick={onImport} className="h-10 gap-2">
            <Upload className="size-4" />
            Nhập Excel
          </Button>
          <Button type="button" variant="outline" onClick={onExport} disabled={exporting} className="h-10 gap-2">
            <Download className="size-4" />
            {exporting ? "Đang xuất..." : "Xuất Excel"}
          </Button>
          {onGrabExport ? (
            <Button type="button" variant="outline" onClick={onGrabExport} className="h-10 gap-2">
              <Package className="size-4" />
              Xuất file Grab
            </Button>
          ) : null}
          <Button type="button" onClick={onAddProduct} className="h-10 gap-2">
            <Plus className="size-4" />
            Thêm sản phẩm
          </Button>
        </div>
      </div>

      {selectedCount > 0 ? (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <span className="font-bold text-primary">Đã chọn {selectedCount}</span>
          <Button type="button" variant="secondary" size="sm" onClick={onClearSelection}>
            Bỏ chọn
          </Button>
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <div className="w-full md:flex-1 md:min-w-[220px]">
          <Input
            type="search"
            value={search}
            onChange={onSearchChange}
            placeholder="Tìm kiếm sản phẩm hoặc SKU..."
            className="h-10 w-full"
          />
        </div>

        <Select value={category} onValueChange={onCategoryChange}>
          <SelectTrigger className="h-10 w-full md:w-[180px]">
            <SelectValue placeholder="Tất cả danh mục" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {categories.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger className="h-10 w-full md:w-[180px]">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </section>
  );
}
