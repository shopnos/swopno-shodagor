import type { Timestamp } from "firebase/firestore";

export type ProductStatus = "draft" | "active" | "archived";
export type ProductType = "simple" | "variable";

/** A purchasable size under one colour/design. Stock and prices are SKU-specific. */
export type ProductSizeVariant = {
  id: string;
  sku: string;
  size: string;
  price: number;
  salePrice?: number;
  stockQuantity: number;
  reservedQuantity: number;
  isActive: boolean;
};

/** One colour/design option. Swatch image is independent of the product gallery. */
export type ProductColor = {
  id: string;
  name: string;
  swatchImageUrl?: string;
  imageUrls: string[];
  sizes: ProductSizeVariant[];
  sortOrder: number;
};

/** Legacy flat variant document retained for backward compatibility during migration. */
export type ProductVariant = {
  id: string;
  productId: string;
  sku: string;
  optionName: string;
  size: string;
  price: number;
  compareAtPrice?: number;
  salePrice?: number;
  stockQuantity: number;
  reservedQuantity: number;
  imageUrls: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  categoryName: string;
  status: ProductStatus;
  productType: ProductType;
  featured: boolean;
  tags: string[];
  imageUrls: string[];
  /** Base SKU/price/stock fields are used only by simple products. */
  sku?: string;
  price?: number;
  salePrice?: number;
  stockQuantity?: number;
  reservedQuantity?: number;
  /** Parent -> colour/design -> size/SKU. Used by variable products. */
  colors?: ProductColor[];
  videoUrl?: string;
  /** Legacy variants subcollection count. */
  variantCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type ProductCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  parentId: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

/** Immutable line-item snapshot stored with an order. */
export type OrderItemSnapshot = {
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};
