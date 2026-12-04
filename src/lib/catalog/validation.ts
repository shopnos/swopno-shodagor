import type { ProductColor, ProductSizeVariant, ProductVariant } from "@/types/catalog";

export type VariantInput = Pick<
  ProductVariant,
  | "sku"
  | "optionName"
  | "size"
  | "price"
  | "compareAtPrice"
  | "stockQuantity"
  | "reservedQuantity"
  | "imageUrls"
  | "isActive"
  | "sortOrder"
>;

export type VariantValidationResult =
  | { valid: true; value: Omit<VariantInput, "sku"> & { sku: string }; errors: [] }
  | { valid: false; value: null; errors: string[] };

export function normalizeSku(value: string): string {
  return value.trim().toUpperCase().replace(/\\s+/g, "-");
}

/** Legacy flat variant validator retained for existing callers and old records. */
export function validateVariantInput(input: VariantInput): VariantValidationResult {
  const errors: string[] = [];
  const sku = normalizeSku(input.sku);
  if (!sku) errors.push("SKU is required.");
  if (!input.optionName.trim()) errors.push("Colour or design name is required.");
  if (!input.size.trim()) errors.push("Size is required.");
  if (!Number.isSafeInteger(input.price) || input.price < 0) errors.push("Price must be a non-negative whole number in BDT.");
  if (input.compareAtPrice !== undefined && (!Number.isSafeInteger(input.compareAtPrice) || input.compareAtPrice < 0)) errors.push("Compare-at price must be a non-negative whole number in BDT.");
  else if (input.compareAtPrice !== undefined && input.compareAtPrice <= input.price) errors.push("Compare-at price must be greater than the selling price.");
  if (!Number.isSafeInteger(input.stockQuantity) || input.stockQuantity < 0) errors.push("Stock quantity must be a non-negative whole number.");
  if (!Number.isSafeInteger(input.reservedQuantity) || input.reservedQuantity < 0 || input.reservedQuantity > input.stockQuantity) errors.push("Reserved quantity must be between zero and stock quantity.");
  if (!Number.isSafeInteger(input.sortOrder) || input.sortOrder < 0) errors.push("Sort order must be a non-negative whole number.");
  if (!Array.isArray(input.imageUrls) || input.imageUrls.some((url) => !url.trim())) errors.push("Variant image URLs must be a list of non-empty values.");
  if (errors.length) return { valid: false, value: null, errors };
  return { valid: true, value: { ...input, sku, optionName: input.optionName.trim(), size: input.size.trim(), imageUrls: [...input.imageUrls] }, errors: [] };
}

export function getAvailableStock(variant: Pick<ProductVariant, "stockQuantity" | "reservedQuantity"> | Pick<ProductSizeVariant, "stockQuantity" | "reservedQuantity">): number {
  return Math.max(0, variant.stockQuantity - variant.reservedQuantity);
}

export function validateColorSizes(colors: ProductColor[]): string[] {
  const errors: string[] = [];
  const seenSkus = new Set<string>();
  if (!colors.length) errors.push("Add at least one colour/design.");
  for (const color of colors) {
    if (!color.name.trim()) errors.push("Every colour/design needs a name.");
    if (!color.sizes.length) errors.push(`Add at least one size for ${color.name || "each colour"}.`);
    for (const size of color.sizes) {
      const sku = normalizeSku(size.sku);
      if (!sku) errors.push(`SKU is required for ${color.name} / ${size.size}.`);
      else if (seenSkus.has(sku)) errors.push(`Duplicate SKU: ${sku}.`);
      seenSkus.add(sku);
      if (!size.size.trim()) errors.push(`Size is required under ${color.name}.`);
      if (!Number.isSafeInteger(size.price) || size.price < 0) errors.push(`Invalid price for ${color.name} / ${size.size}.`);
      if (size.salePrice !== undefined && (!Number.isSafeInteger(size.salePrice) || size.salePrice < 0 || size.salePrice >= size.price)) errors.push(`Sale price must be lower than regular price for ${color.name} / ${size.size}.`);
      if (!Number.isSafeInteger(size.stockQuantity) || size.stockQuantity < 0) errors.push(`Invalid stock for ${color.name} / ${size.size}.`);
      if (!Number.isSafeInteger(size.reservedQuantity) || size.reservedQuantity < 0 || size.reservedQuantity > size.stockQuantity) errors.push(`Invalid reserved stock for ${color.name} / ${size.size}.`);
    }
  }
  return errors;
}
