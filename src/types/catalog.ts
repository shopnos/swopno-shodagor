import type { Timestamp } from "firebase/firestore";

export type ProductStatus = "draft" | "active" | "archived";

export type ProductVariant = {
  id: string;
  productId: string;
  sku: string;
  /** Customer-facing colour or design name, for example Navy Blue. */
  optionName: string;
  /** Size label, for example M, XL, or 6-7 years. */
  size: string;
  price: number;
  compareAtPrice?: number;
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
  featured: boolean;
  tags: string[];
  imageUrls: string[];
  /** Variant documents live at products/{productId}/variants/{variantId}. */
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
