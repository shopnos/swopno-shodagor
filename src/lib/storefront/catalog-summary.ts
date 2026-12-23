/* eslint-disable @typescript-eslint/no-explicit-any */
export function getCatalogPrice(product: Record<string, any>): number {
  if (product.productType === "simple") return Number(product.salePrice ?? product.price ?? 0);
  const colors = Array.isArray(product.colors) ? product.colors : [];
  const prices = colors.flatMap((color: any) =>
    (Array.isArray(color.sizes) ? color.sizes : [])
      .filter((size: any) => size.isActive !== false)
      .map((size: any) => size.salePrice ?? color.salePrice ?? size.price ?? color.price)
      .filter((value: unknown): value is number => typeof value === "number" && Number.isFinite(value))
  );
  return prices.length ? Math.min(...prices) : 0;
}

export function getCatalogStock(product: Record<string, any>): number {
  if (product.productType === "simple") {
    return Math.max(0, Number(product.stockQuantity ?? 0) - Number(product.reservedQuantity ?? 0));
  }
  const colors = Array.isArray(product.colors) ? product.colors : [];
  return colors.reduce((total: number, color: any) => {
    const activeSizes = Array.isArray(color.sizes) ? color.sizes.filter((size: any) => size.isActive !== false) : [];
    let stock = activeSizes.some((size: any) => size.stockQuantity === undefined)
      ? Math.max(0, Number(color.stockQuantity ?? 0) - Number(color.reservedQuantity ?? 0))
      : 0;
    for (const size of activeSizes) {
      if (size.stockQuantity !== undefined) {
        stock += Math.max(0, Number(size.stockQuantity ?? 0) - Number(size.reservedQuantity ?? 0));
      }
    }
    return total + stock;
  }, 0);
}
export type CatalogPricing = {
  regularPrice: number;
  salePrice?: number;
  discountPercent: number;
};

export function getCatalogPricing(product: Record<string, any>): CatalogPricing {
  if (product.productType === "simple") {
    const rawPrice = typeof product.price === "number" && Number.isFinite(product.price) ? product.price : 0;
    const rawSale = typeof product.salePrice === "number" && Number.isFinite(product.salePrice) ? product.salePrice : undefined;
    if (rawSale !== undefined && rawSale > 0 && rawPrice > rawSale) {
      return {
        regularPrice: rawPrice,
        salePrice: rawSale,
        discountPercent: Math.round(((rawPrice - rawSale) / rawPrice) * 100),
      };
    }
    return {
      regularPrice: rawSale ?? rawPrice,
      discountPercent: 0,
    };
  }
  const colors = Array.isArray(product.colors) ? product.colors : [];
  let best: { effective: number; regular: number; sale?: number } | null = null;
  for (const color of colors) {
    const sizes = Array.isArray(color.sizes) ? color.sizes : [];
    for (const size of sizes) {
      if (size.isActive === false) continue;
      const regular = size.price ?? color.price;
      const sale = size.salePrice ?? color.salePrice;
      const effective = sale ?? regular;
      if (typeof effective !== "number" || !Number.isFinite(effective)) continue;
      const regularNum = typeof regular === "number" && Number.isFinite(regular) ? regular : effective;
      const saleNum = typeof sale === "number" && Number.isFinite(sale) && sale > 0 && regularNum > sale ? sale : undefined;
      if (!best || effective < best.effective) {
        best = { effective, regular: regularNum, sale: saleNum };
      }
    }
  }
  if (!best) return { regularPrice: 0, discountPercent: 0 };
  if (best.sale !== undefined) {
    return {
      regularPrice: best.regular,
      salePrice: best.sale,
      discountPercent: Math.round(((best.regular - best.sale) / best.regular) * 100),
    };
  }
  return { regularPrice: best.effective, discountPercent: 0 };
}
