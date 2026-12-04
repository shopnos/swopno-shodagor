import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
  type DocumentData,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Product, ProductColor, ProductSizeVariant } from "@/types/catalog";

function numberValue(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function mapLegacyVariants(rows: DocumentData[]): ProductColor[] {
  const groups = new Map<string, ProductColor>();
  for (const row of rows) {
    const optionName = stringValue(row.optionName, "অন্যান্য");
    const colorId = optionName.trim().toLocaleLowerCase("en");
    const size: ProductSizeVariant = {
      id: stringValue(row.id),
      sku: stringValue(row.sku),
      size: stringValue(row.size, "এক সাইজ"),
      price: numberValue(row.price),
      ...(typeof row.salePrice === "number" ? { salePrice: row.salePrice } : {}),
      stockQuantity: numberValue(row.stockQuantity),
      reservedQuantity: numberValue(row.reservedQuantity),
      isActive: row.isActive !== false,
    };
    const existing = groups.get(colorId);
    if (existing) {
      existing.sizes.push(size);
      existing.imageUrls = [...new Set([...existing.imageUrls, ...stringArray(row.imageUrls)])];
    } else {
      const images = stringArray(row.imageUrls);
      groups.set(colorId, {
        id: colorId || "legacy-option",
        name: optionName,
        ...(images[0] ? { swatchImageUrl: images[0] } : {}),
        imageUrls: images,
        sizes: [size],
        sortOrder: numberValue(row.sortOrder),
      });
    }
  }
  return [...groups.values()].sort((a, b) => a.sortOrder - b.sortOrder);
}

function mapProduct(id: string, data: DocumentData, legacyColors: ProductColor[] = []): Product {
  const colors = Array.isArray(data.colors)
    ? data.colors as ProductColor[]
    : legacyColors;
  const productType = data.productType === "simple" ? "simple" : "variable";
  return {
    id,
    slug: stringValue(data.slug),
    name: stringValue(data.name, "নামবিহীন পণ্য"),
    shortDescription: stringValue(data.shortDescription),
    description: stringValue(data.description),
    categoryId: stringValue(data.categoryId),
    categoryName: stringValue(data.categoryName),
    status: data.status === "active" || data.status === "archived" ? data.status : "draft",
    productType,
    featured: data.featured === true,
    tags: stringArray(data.tags),
    imageUrls: stringArray(data.imageUrls),
    ...(typeof data.sku === "string" ? { sku: data.sku } : {}),
    ...(typeof data.price === "number" ? { price: data.price } : {}),
    ...(typeof data.salePrice === "number" ? { salePrice: data.salePrice } : {}),
    ...(typeof data.stockQuantity === "number" ? { stockQuantity: data.stockQuantity } : {}),
    ...(typeof data.reservedQuantity === "number" ? { reservedQuantity: data.reservedQuantity } : {}),
    ...(productType === "variable" ? { colors } : {}),
    ...(typeof data.videoUrl === "string" ? { videoUrl: data.videoUrl } : {}),
    variantCount: numberValue(data.variantCount, legacyColors.reduce((total, color) => total + color.sizes.length, 0)),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

/**
 * Public storefront read. Firestore Security Rules must explicitly allow
 * reading active product documents before this can return catalog data.
 */
export async function getActiveProductBySlug(slug: string): Promise<Product | null> {
  if (!db) throw new Error("Firebase is not configured. Storefront catalog is unavailable.");
  const matches = await getDocs(query(
    collection(db, "products"),
    where("slug", "==", slug),
    where("status", "==", "active"),
    limit(1),
  ));
  const productDoc = matches.docs[0];
  if (!productDoc) return null;

  const data = productDoc.data();
  let legacyColors: ProductColor[] = [];
  if (data.productType !== "simple" && !Array.isArray(data.colors)) {
    const legacy = await getDocs(collection(db, "products", productDoc.id, "variants"));
    legacyColors = mapLegacyVariants(legacy.docs.map((item) => ({ ...item.data(), id: item.id })));
  }
  return mapProduct(productDoc.id, data, legacyColors);
}

/** Fetch one active product by document ID for trusted admin tooling. */
export async function getActiveProductById(productId: string): Promise<Product | null> {
  if (!db) throw new Error("Firebase is not configured.");
  const snapshot = await getDoc(doc(db, "products", productId));
  if (!snapshot.exists() || snapshot.data().status !== "active") return null;
  const data = snapshot.data();
  let legacyColors: ProductColor[] = [];
  if (data.productType !== "simple" && !Array.isArray(data.colors)) {
    const legacy = await getDocs(collection(db, "products", snapshot.id, "variants"));
    legacyColors = mapLegacyVariants(legacy.docs.map((item) => ({ ...item.data(), id: item.id })));
  }
  return mapProduct(snapshot.id, data, legacyColors);
}
