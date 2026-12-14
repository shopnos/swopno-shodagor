import type { ProductColor, ProductSizeVariant, ProductType } from "@/types/catalog";

export type ProductCreateInput = {
  name: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  tags: string[];
  productType: ProductType;
  sku?: string;
  price?: number;
  costPrice?: number;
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
}

function validateSize(size: ProductSizeVariant, errors: string[]) {
  if (!size || typeof size !== "object") {
    errors.push("Invalid size variation.");
    return;
  }
  const sku = typeof size.sku === "string" ? size.sku.trim().toUpperCase() : "";
  if (sku && sku.length > 80) errors.push("Invalid legacy SKU.");
  if (typeof size.size !== "string" || !size.size.trim() || size.size.length > 40) errors.push("Every variation needs a size name.");
  if (size.price !== undefined && !isNonNegativeInteger(size.price)) errors.push(`Invalid legacy price for ${size.size}.`);
  if (size.costPrice !== undefined && !isNonNegativeInteger(size.costPrice)) errors.push(`Invalid cost price for ${size.size}.`);
  if (size.salePrice !== undefined && (!isNonNegativeInteger(size.salePrice) || size.salePrice >= (size.price ?? 0))) errors.push(`Invalid legacy sale price for ${size.size}.`);
  if (size.stockQuantity !== undefined && !isNonNegativeInteger(size.stockQuantity)) errors.push(`Invalid separate stock for ${size.size}.`);
  if (size.stockQuantity !== undefined && (!isNonNegativeInteger(size.reservedQuantity ?? 0) || (size.reservedQuantity ?? 0) > size.stockQuantity)) errors.push(`Invalid reserved quantity for ${size.size}.`);
  if (typeof size.id !== "string" || !size.id || size.id.length > 100) errors.push("Invalid variation ID.");
}

export function validateProductCreateInput(value: unknown): { valid: true; value: ProductCreateInput } | { valid: false; errors: string[] } {
  const errors: string[] = [];
  if (!value || typeof value !== "object" || Array.isArray(value)) return { valid: false, errors: ["Invalid request body."] };
  const input = value as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 180) errors.push("Product name is required and must be at most 180 characters.");
  if (input.productType !== "simple" && input.productType !== "variable") errors.push("Product type must be simple or variable.");
  const categoryName = typeof input.categoryName === "string" ? input.categoryName.trim() : "";
  const shortDescription = typeof input.shortDescription === "string" ? input.shortDescription.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const tags = Array.isArray(input.tags) ? input.tags : [];
  if (categoryName.length > 120) errors.push("Category name must be at most 120 characters.");
  if (shortDescription.length > 300) errors.push("Short description must be at most 300 characters.");
  if (description.length > 10000) errors.push("Description must be at most 10000 characters.");
  if (tags.length > 30 || tags.some((tag) => typeof tag !== "string" || !tag.trim() || tag.length > 40)) errors.push("Use at most 30 valid tags, each no longer than 40 characters.");
  const imageUrls = Array.isArray(input.imageUrls) ? input.imageUrls : [];
  if (imageUrls.length > 20 || imageUrls.some((url) => !validImageUrl(url))) errors.push("Product images must be valid HTTP(S) URLs (maximum 20).");
  const videoUrl = typeof input.videoUrl === "string" && input.videoUrl.trim() ? input.videoUrl.trim() : undefined;
  if (videoUrl && (videoUrl.length > 2048 || !validMediaUrl(videoUrl))) errors.push("Video URL must be a valid HTTPS URL.");

  if (input.productType === "simple") {
    const sku = typeof input.sku === "string" ? input.sku.trim().toUpperCase() : "";
    if (!sku || sku.length > 80) errors.push("A valid SKU is required for a simple product.");
    if (!isNonNegativeInteger(input.price)) errors.push("A valid whole-number price is required.");
    if (input.costPrice !== undefined && !isNonNegativeInteger(input.costPrice)) errors.push("Cost price must be a non-negative whole number.");
    if (input.salePrice !== undefined && (!isNonNegativeInteger(input.salePrice) || input.salePrice >= Number(input.price))) errors.push("Sale price must be lower than regular price.");
    if (!isNonNegativeInteger(input.stockQuantity)) errors.push("A valid stock quantity is required.");
    if (errors.length) return { valid: false, errors };
    return { valid: true, value: { name, categoryName, shortDescription, description, tags: tags.map((tag) => tag.trim()).filter(Boolean), productType: "simple", sku, price: input.price as number, ...(input.costPrice !== undefined ? { costPrice: input.costPrice as number } : {}), ...(input.salePrice !== undefined ? { salePrice: input.salePrice as number } : {}), stockQuantity: input.stockQuantity as number, imageUrls: imageUrls as string[], colors: [], ...(videoUrl ? { videoUrl } : {}) } };
  }

  if (!Array.isArray(input.colors) || input.colors.length < 1 || input.colors.length > 100) errors.push("Variable products need 1 to 100 colour/design groups.");
  const colors = Array.isArray(input.colors) ? input.colors as ProductColor[] : [];
  const totalSizes = colors.reduce((total, color) => total + (Array.isArray(color?.sizes) ? color.sizes.length : 0), 0);
  if (totalSizes > 400) errors.push("A product may contain at most 400 SKU variations per save.");
  for (const color of colors) {
    if (!color || typeof color !== "object" || typeof color.id !== "string" || !color.id || typeof color.name !== "string" || !color.name.trim() || color.name.length > 80) {
      errors.push("Every colour/design needs an ID and name.");
      continue;
    }
    if (!isNonNegativeInteger(color.price)) errors.push(`Invalid regular price for ${color.name}.`);
    if (color.costPrice !== undefined && !isNonNegativeInteger(color.costPrice)) errors.push(`Invalid cost price for ${color.name}.`);
    if (color.salePrice !== undefined && (!isNonNegativeInteger(color.salePrice) || color.salePrice >= (color.price ?? 0))) errors.push(`Invalid sale price for ${color.name}.`);
    if (!isNonNegativeInteger(color.stockQuantity)) errors.push(`Invalid colour stock for ${color.name}.`);
    if (color.swatchImageUrl && !validImageUrl(color.swatchImageUrl)) errors.push(`Invalid swatch image URL for ${color.name}.`);
    if (!Array.isArray(color.imageUrls) || color.imageUrls.length > 20 || color.imageUrls.some((url) => !validImageUrl(url))) errors.push(`Invalid product images for ${color.name}.`);
    if (!Array.isArray(color.sizes) || color.sizes.length < 1 || color.sizes.length > 100) {
      errors.push(`Add 1 to 100 sizes for ${color.name}.`);
      continue;
    }
    for (const size of color.sizes) validateSize(size, errors);
  }
  if (errors.length) return { valid: false, errors };
  return { valid: true, value: { name, categoryName, shortDescription, description, tags: tags.map((tag) => tag.trim()).filter(Boolean), productType: "variable", colors, imageUrls: imageUrls as string[], ...(videoUrl ? { videoUrl } : {}) } };
}
