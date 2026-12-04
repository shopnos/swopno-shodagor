import type { ProductVariant } from "@/types/catalog";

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

/** Normalize an SKU consistently before duplicate checks or persistence. */
export function normalizeSku(value: string): string {
  return value.trim().toUpperCase().replace(/\\s+/g, "-");
}

/**
 * Validate a purchasable size-level variant before it reaches Firestore.
 * This is client-side data hygiene only; the same invariants must also be
 * enforced by trusted server code before stock or order records are changed.
 */
export function validateVariantInput(input: VariantInput): VariantValidationResult {
  const errors: string[] = [];
  const sku = normalizeSku(input.sku);

  if (!sku) errors.push("SKU is required.");
  if (!input.optionName.trim()) errors.push("Colour or design name is required.");
  if (!input.size.trim()) errors.push("Size is required.");

  if (!Number.isSafeInteger(input.price) || input.price < 0) {
    errors.push("Price must be a non-negative whole number in BDT.");
  }

  if (
    input.compareAtPrice !== undefined &&
    (!Number.isSafeInteger(input.compareAtPrice) || input.compareAtPrice < 0)
  ) {
    errors.push("Compare-at price must be a non-negative whole number in BDT.");
  } else if (
    input.compareAtPrice !== undefined &&
    input.compareAtPrice <= input.price
  ) {
    errors.push("Compare-at price must be greater than the selling price.");
  }

  if (!Number.isSafeInteger(input.stockQuantity) || input.stockQuantity < 0) {
    errors.push("Stock quantity must be a non-negative whole number.");
  }

  if (
    !Number.isSafeInteger(input.reservedQuantity) ||
    input.reservedQuantity < 0 ||
    input.reservedQuantity > input.stockQuantity
  ) {
    errors.push("Reserved quantity must be between zero and available stock quantity.");
  }

  if (!Number.isSafeInteger(input.sortOrder) || input.sortOrder < 0) {
    errors.push("Sort order must be a non-negative whole number.");
  }

  if (!Array.isArray(input.imageUrls) || input.imageUrls.some((url) => !url.trim())) {
    errors.push("Variant image URLs must be a list of non-empty values.");
  }

  if (errors.length > 0) {
    return { valid: false, value: null, errors };
  }

  return {
    valid: true,
    value: {
      ...input,
      sku,
      optionName: input.optionName.trim(),
      size: input.size.trim(),
      imageUrls: [...input.imageUrls],
    },
    errors: [],
  };
}

/** Quantity that can be sold without counting reserved stock. */
export function getAvailableStock(variant: Pick<ProductVariant, "stockQuantity" | "reservedQuantity">): number {
  return Math.max(0, variant.stockQuantity - variant.reservedQuantity);
}
