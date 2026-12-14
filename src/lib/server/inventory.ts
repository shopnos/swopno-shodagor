/* Runtime guards are applied to Firestore data before it reaches customer responses. */
/* eslint-disable @typescript-eslint/no-explicit-any */

export type InventorySelection = { colorId?: string; sizeId?: string; quantity: number };
export type InventoryPool = { type: "simple" } | { type: "color" | "size"; colorId: string; sizeId: string };
export type InventoryMutation = {
  productPatch: Record<string, unknown>;
  inventory: InventoryPool;
  unitPrice: number;
  unitCost?: number;
  sku: string;
  variantName: string;
  imageUrl: string | null;
};

export function reserveInventory(product: Record<string, any>, selection: InventorySelection): InventoryMutation {
  const { quantity } = selection;
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error("INVALID_QUANTITY");
  const imageUrl = typeof product.imageUrls?.[0] === "string" ? product.imageUrls[0] : null;

  if (product.productType === "simple") {
    const stock = Number(product.stockQuantity ?? 0);
    const reserved = Number(product.reservedQuantity ?? 0);
    if (!Number.isSafeInteger(stock) || stock - reserved < quantity) throw new Error("OUT_OF_STOCK");
    const unitPrice = Number(product.salePrice ?? product.price);
    if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) throw new Error("INVALID_PRICE");
    return {
      productPatch: { stockQuantity: stock - quantity },
      inventory: { type: "simple" },
      unitPrice, ...(Number.isSafeInteger(product.costPrice) ? { unitCost: Number(product.costPrice) } : {}), sku: String(product.sku ?? ""), variantName: "একক পণ্য", imageUrl,
    };
  }

  const colors = Array.isArray(product.colors) ? product.colors : [];
  const colorIndex = colors.findIndex((color: any) => color.id === selection.colorId);
  if (colorIndex < 0) throw new Error("VARIANT_UNAVAILABLE");
  const color = colors[colorIndex];
  const sizeIndex = Array.isArray(color.sizes) ? color.sizes.findIndex((size: any) => size.id === selection.sizeId) : -1;
  if (sizeIndex < 0) throw new Error("VARIANT_UNAVAILABLE");
  const size = color.sizes[sizeIndex];
  if (size.isActive === false) throw new Error("VARIANT_UNAVAILABLE");

  const independent = size.stockQuantity !== undefined;
  const poolStock = Number(independent ? size.stockQuantity : color.stockQuantity ?? 0);
  const poolReserved = Number(independent ? size.reservedQuantity ?? 0 : color.reservedQuantity ?? 0);
  if (!Number.isSafeInteger(poolStock) || poolStock - poolReserved < quantity) throw new Error("OUT_OF_STOCK");
  const unitPrice = Number(size.salePrice ?? color.salePrice ?? size.price ?? color.price);
  if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) throw new Error("INVALID_PRICE");

  const nextColors = colors.map((item: any, ci: number) => {
    if (ci !== colorIndex) return item;
    if (independent) return {
      ...item,
      sizes: item.sizes.map((entry: any, si: number) => si === sizeIndex ? { ...entry, stockQuantity: poolStock - quantity } : entry),
    };
    return { ...item, stockQuantity: poolStock - quantity };
  });
  return {
    productPatch: { colors: nextColors },
    inventory: { type: independent ? "size" : "color", colorId: String(color.id), sizeId: String(size.id) },
    unitPrice, ...(Number.isSafeInteger(size.costPrice ?? color.costPrice) ? { unitCost: Number(size.costPrice ?? color.costPrice) } : {}), sku: String(size.sku ?? ""), variantName: [color.name, size.size].filter(Boolean).join(" / "),
    imageUrl: color.imageUrls?.[0] ?? imageUrl,
  };
}

export function restoreInventory(product: Record<string, any>, inventory: InventoryPool, quantity: number): Record<string, unknown> {
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error("INVALID_QUANTITY");
  if (inventory.type === "simple") return { stockQuantity: Number(product.stockQuantity ?? 0) + quantity };
  const colors = Array.isArray(product.colors) ? [...product.colors] : [];
  const colorIndex = colors.findIndex((color: any) => color.id === inventory.colorId);
  if (colorIndex < 0) throw new Error("INVENTORY_POOL_MISSING");
  if (inventory.type === "size") {
    const sizes = [...(colors[colorIndex].sizes ?? [])];
    const sizeIndex = sizes.findIndex((size: any) => size.id === inventory.sizeId);
    if (sizeIndex < 0) throw new Error("INVENTORY_POOL_MISSING");
    sizes[sizeIndex] = { ...sizes[sizeIndex], stockQuantity: Number(sizes[sizeIndex].stockQuantity ?? 0) + quantity };
    colors[colorIndex] = { ...colors[colorIndex], sizes };
  } else {
    colors[colorIndex] = { ...colors[colorIndex], stockQuantity: Number(colors[colorIndex].stockQuantity ?? 0) + quantity };
  }
  return { colors };
}
