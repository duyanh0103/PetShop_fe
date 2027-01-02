import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";

import productSchema, { createProductSchema, toPackageNumber } from "@/pages/products/schemas/productSchema";
import { zodResolver } from "@/lib/zodResolver";

const defaultProductFormValues = {
  productName: "",
  sku: "",
  categoryIds: [],
  price: 0,
  quantity: 0,
  description: "",
  flavor: "",
  groupName: "",
  imageUrl: "",
  images: [],
  gtin: "",
  lengthCm: "",
  widthCm: "",
  heightCm: "",
  weightKg: "",
  isActive: true,
};

const PACKAGE_FIELDS = ["lengthCm", "widthCm", "heightCm", "weightKg"];

function parseNumericValue(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const normalized = String(value).replace(/,/g, "");
  const parsed = Number(normalized);

  return Number.isNaN(parsed) ? "" : parsed;
}

function normalizeDefaultValues(defaultValues) {
  return {
    ...defaultProductFormValues,
    ...defaultValues,
    price: parseNumericValue(defaultValues?.price),
    quantity: parseNumericValue(defaultValues?.quantity),
    description: defaultValues?.description ?? "",
    flavor: defaultValues?.flavor ?? "",
    groupName: defaultValues?.groupName ?? "",
    imageUrl: defaultValues?.imageUrl ?? "",
    images: defaultValues?.images ?? [],
    gtin: defaultValues?.gtin ?? "",
    ...Object.fromEntries(PACKAGE_FIELDS.map((key) => [key, defaultValues?.[key] == null ? "" : String(defaultValues[key])])),
    isActive: defaultValues?.isActive ?? true,
  };
}

export function useProductForm({
  defaultValues,
  onSubmit,
  loading = false,
  isEditMode = false,
}) {
  const normalizedDefaultValues = useMemo(
    () => normalizeDefaultValues(defaultValues),
    [defaultValues]
  );
  const defaultValuesKey = useMemo(
    () => JSON.stringify(normalizedDefaultValues),
    [normalizedDefaultValues]
  );

  const form = useForm({
    resolver: zodResolver(isEditMode ? productSchema : createProductSchema),
    defaultValues: normalizedDefaultValues,
    mode: "onTouched",
  });

  const { reset, handleSubmit, control, register, formState } = form;

  useEffect(() => {
    reset(normalizedDefaultValues);
  }, [defaultValuesKey, normalizedDefaultValues, reset]);

  const submitHandler = handleSubmit(async (values) => {
    const normalizedValues = {
      ...values,
      sku: String(values.sku ?? "").trim().toUpperCase(),
      description: values.description || undefined,
      imageUrl: values.imageUrl || undefined,
      // null, not undefined, so clearing the field on edit actually clears it.
      flavor: values.flavor || null,
      groupName: values.groupName || null,
      gtin: values.gtin || null,
      ...Object.fromEntries(PACKAGE_FIELDS.map((key) => [key, toPackageNumber(values[key])])),
    };

    await onSubmit?.(normalizedValues);
  });

  return {
    control,
    register,
    formState,
    handleSubmit: submitHandler,
    loading,
  };
}

export { defaultProductFormValues };
