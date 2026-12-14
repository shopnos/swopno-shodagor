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
