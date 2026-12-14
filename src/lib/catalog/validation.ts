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
  return Math.max(0, (variant.stockQuantity ?? 0) - (variant.reservedQuantity ?? 0));
}

export function getAvailableColorSizeStock(
  color: Pick<ProductColor, "stockQuantity" | "reservedQuantity">,
  size: Pick<ProductSizeVariant, "stockQuantity" | "reservedQuantity">,
): number {
  const stockQuantity = size.stockQuantity ?? color.stockQuantity ?? 0;
  const reservedQuantity = size.stockQuantity !== undefined
    ? (size.reservedQuantity ?? 0)
    : (color.reservedQuantity ?? 0);
  return Math.max(0, stockQuantity - reservedQuantity);
}

export function validateColorSizes(colors: ProductColor[]): string[] {
  const errors: string[] = [];
  if (!colors.length) errors.push("Add at least one colour/design.");
  for (const color of colors) {
    if (!color.name.trim()) errors.push("Every colour/design needs a name.");
    if (!Number.isSafeInteger(color.price) || (color.price ?? -1) < 0) errors.push(`Enter a valid regular price for ${color.name || "each colour"}.`);
    if (color.salePrice !== undefined && (!Number.isSafeInteger(color.salePrice) || color.salePrice < 0 || color.salePrice >= (color.price ?? 0))) errors.push(`Sale price must be lower than regular price for ${color.name}.`);
    if (!Number.isSafeInteger(color.stockQuantity) || (color.stockQuantity ?? -1) < 0) errors.push(`Enter a valid stock quantity for ${color.name || "each colour"}.`);
    if (!color.sizes.length) errors.push(`Add at least one size for ${color.name || "each colour"}.`);
    const seenSizes = new Set<string>();
    for (const size of color.sizes) {
      const normalizedSize = size.size.trim().toLocaleLowerCase("en");
      if (!normalizedSize) errors.push(`Size is required under ${color.name}.`);
      else if (seenSizes.has(normalizedSize)) errors.push(`Duplicate size ${size.size} under ${color.name}.`);
      seenSizes.add(normalizedSize);
      if (size.stockQuantity !== undefined && (!Number.isSafeInteger(size.stockQuantity) || size.stockQuantity < 0)) errors.push(`Invalid separate stock for ${color.name} / ${size.size}.`);
      if (size.stockQuantity !== undefined && (!Number.isSafeInteger(size.reservedQuantity ?? 0) || (size.reservedQuantity ?? 0) > size.stockQuantity)) errors.push(`Invalid reserved stock for ${color.name} / ${size.size}.`);
    }
  }
  return errors;
}
