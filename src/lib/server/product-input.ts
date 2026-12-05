import type { ProductColor, ProductSizeVariant, ProductType } from "@/types/catalog";

export type ProductCreateInput = {
  name: string;
  productType: ProductType;
  sku?: string;
  price?: number;
  salePrice?: number;
  stockQuantity?: number;
  videoUrl?: string;
  imageUrls: string[];
  colors: ProductColor[];
};

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function validImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function validMediaUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}mport type { ProductColor, ProductSizeVariant, ProductType } from "@/types/catalog";

export type ProductCreateInput = {
  name: string;
  productType: ProductType;
  sku?: string;
  price?: number;
  salePrice?: number;
  stockQuantity?: number;
  videoUrl?: string;
  imageUrls: string[];
  colors: ProductColor[];
};

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function validImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function validYouTubeUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    return url.hostname === "youtu.be" || url.hostname === "www.youtube.com" ||
      url.hostname === "youtube.com" || url.hostname === "m.youtube.com";
  } catch {
    return false;
  }
}

function validateSize(size: ProductSizeVariant, seenSkus: Set<string>, errors: string[]) {
  if (!size || typeof size !== "object") {
    errors.push("Invalid size variation.");
    return;
  }
  const sku = typeof size.sku === "string" ? size.sku.trim().toUpperCase() : "";
  if (!sku || sku.length > 80) errors.push("Every size needs a valid SKU.");
  else if (seenSkus.has(sku)) errors.push(`Duplicate SKU: ${sku}.`);
  else seenSkus.add(sku);
  if (typeof size.size !== "string" || !size.size.trim() || size.size.length > 40) errors.push("Every variation needs a size name.");
  if (!isNonNegativeInteger(size.price)) errors.push(`Invalid price for SKU ${sku}.`);
  if (size.salePrice !== undefined && (!isNonNegativeInteger(size.salePrice) || size.salePrice >= size.price)) errors.push(`Invalid sale price for SKU ${sku}.`);
  if (!isNonNegativeInteger(size.stockQuantity)) errors.push(`Invalid stock for SKU ${sku}.`);
  if (!isNonNegativeInteger(size.reservedQuantity ?? 0) || (size.reservedQuantity ?? 0) > size.stockQuantity) errors.push(`Invalid reserved quantity for SKU ${sku}.`);
  if (typeof size.id !== "string" || !size.id || size.id.length > 100) errors.push("Invalid variation ID.");
}

export function validateProductCreateInput(value: unknown): { valid: true; value: ProductCreateInput } | { valid: false; errors: string[] } {
  const errors: string[] = [];
  if (!value || typeof value !== "object" || Array.isArray(value)) return { valid: false, errors: ["Invalid request body."] };
  const input = value as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 180) errors.push("Product name is required and must be at most 180 characters.");
  if (input.productType !== "simple" && input.productType !== "variable") errors.push("Product type must be simple or variable.");
  const imageUrls = Array.isArray(input.imageUrls) ? input.imageUrls : [];
  if (imageUrls.length > 20 || imageUrls.some((url) => !validImageUrl(url))) errors.push("Product images must be valid HTTP(S) URLs (maximum 20).");
  const videoUrl = typeof input.videoUrl === "string" && input.videoUrl.trim() ? input.videoUrl.trim() : undefined;
  if (videoUrl && (videoUrl.length > 2048 || !validMediaUrl(videoUrl))) errors.push("Video URL must be a valid HTTPS URL.");

  if (input.productType === "simple") {
    const sku = typeof input.sku === "string" ? input.sku.trim().toUpperCase() : "";
    if (!sku || sku.length > 80) errors.push("A valid SKU is required for a simple product.");
    if (!isNonNegativeInteger(input.price)) errors.push("A valid whole-number price is required.");
    if (input.salePrice !== undefined && (!isNonNegativeInteger(input.salePrice) || input.salePrice >= Number(input.price))) errors.push("Sale price must be lower than regular price.");
    if (!isNonNegativeInteger(input.stockQuantity)) errors.push("A valid stock quantity is required.");
    if (errors.length) return { valid: false, errors };
    return { valid: true, value: { name, productType: "simple", sku, price: input.price as number, ...(input.salePrice !== undefined ? { salePrice: input.salePrice as number } : {}), stockQuantity: input.stockQuantity as number, imageUrls: imageUrls as string[], colors: [], ...(videoUrl ? { videoUrl } : {}) } };
  }

  if (!Array.isArray(input.colors) || input.colors.length < 1 || input.colors.length > 100) errors.push("Variable products need 1 to 100 colour/design groups.");
  const colors = Array.isArray(input.colors) ? input.colors as ProductColor[] : [];
  const totalSizes = colors.reduce((total, color) => total + (Array.isArray(color?.sizes) ? color.sizes.length : 0), 0);
  if (totalSizes > 400) errors.push("A product may contain at most 400 SKU variations per save.");
  const seenSkus = new Set<string>();
  for (const color of colors) {
    if (!color || typeof color !== "object" || typeof color.id !== "string" || !color.id || typeof color.name !== "string" || !color.name.trim() || color.name.length > 80) {
      errors.push("Every colour/design needs an ID and name.");
      continue;
    }
    if (color.swatchImageUrl && !validImageUrl(color.swatchImageUrl)) errors.push(`Invalid swatch image URL for ${color.name}.`);
    if (!Array.isArray(color.imageUrls) || color.imageUrls.length > 20 || color.imageUrls.some((url) => !validImageUrl(url))) errors.push(`Invalid product images for ${color.name}.`);
    if (!Array.isArray(color.sizes) || color.sizes.length < 1 || color.sizes.length > 100) {
      errors.push(`Add 1 to 100 sizes for ${color.name}.`);
      continue;
    }
    for (const size of color.sizes) validateSize(size, seenSkus, errors);
  }
  if (errors.length) return { valid: false, errors };
  return { valid: true, value: { name, productType: "variable", colors, imageUrls: imageUrls as string[], ...(videoUrl ? { videoUrl } : {}) } };
}
