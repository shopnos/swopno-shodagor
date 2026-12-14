export type ReportOrder = {
  status?: string;
  total?: number;
  subtotal?: number;
  deliveryFee?: number;
  createdAt?: string | Date | null;
  items?: Array<{ productId?: string; productName?: string; quantity?: number; lineTotal?: number; unitPrice?: number }>;
};

export function summarizeOrders(orders: ReportOrder[]) {
  const summary = {
    orderCount: orders.length,
    cancelledCount: 0,
    pendingCount: 0,
    processingCount: 0,
    shippedCount: 0,
    deliveredCount: 0,
    completedCount: 0,
    grossSales: 0,
    productSales: 0,
    deliveryFees: 0,
    itemQuantity: 0,
    averageOrderValue: 0,
    topProducts: [] as Array<{ productId: string; productName: string; quantity: number; sales: number }>,
  };
  const products = new Map<string, { productId: string; productName: string; quantity: number; sales: number }>();

  for (const order of orders) {
    const status = order.status ?? "pending";
    if (status === "cancelled") { summary.cancelledCount += 1; continue; }
    if (status === "pending") summary.pendingCount += 1;
    if (status === "processing") summary.processingCount += 1;
    if (status === "shipped") summary.shippedCount += 1;
    if (status === "delivered") summary.deliveredCount += 1;
    if (status === "delivered") summary.completedCount += 1;
    summary.grossSales += Number(order.total ?? 0);
    summary.productSales += Number(order.subtotal ?? 0);
    summary.deliveryFees += Number(order.deliveryFee ?? 0);
    for (const item of order.items ?? []) {
      const quantity = Number(item.quantity ?? 0);
      const sales = Number(item.lineTotal ?? (Number(item.unitPrice ?? 0) * quantity));
      summary.itemQuantity += quantity;
      const productId = String(item.productId ?? item.productName ?? "unknown");
      const existing = products.get(productId) ?? {
        productId, productName: String(item.productName ?? "নামহীন পণ্য"), quantity: 0, sales: 0,
      };
      existing.quantity += quantity;
      existing.sales += sales;
      products.set(productId, existing);
    }
  }
  summary.averageOrderValue = summary.orderCount - summary.cancelledCount > 0
    ? Math.round(summary.grossSales / (summary.orderCount - summary.cancelledCount)) : 0;
  summary.topProducts = [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 10);
  return summary;
}
