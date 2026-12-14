import test from "node:test";
import assert from "node:assert/strict";
import { summarizeOrders } from "../src/lib/server/report-summary.ts";

test("report excludes cancelled orders and aggregates sales and products", () => {
  const result = summarizeOrders([
    { status: "delivered", total: 570, subtotal: 500, deliveryFee: 70, items: [{ productId: "p1", productName: "Jacket", quantity: 2, lineTotal: 500 }] },
    { status: "pending", total: 220, subtotal: 120, deliveryFee: 100, items: [{ productId: "p2", productName: "Cap", quantity: 1, lineTotal: 120 }] },
    { status: "cancelled", total: 300, subtotal: 200, deliveryFee: 100, items: [{ productId: "p1", productName: "Jacket", quantity: 1, lineTotal: 200 }] },
  ]);
  assert.equal(result.orderCount, 3);
  assert.equal(result.cancelledCount, 1);
  assert.equal(result.grossSales, 790);
  assert.equal(result.productSales, 620);
  assert.equal(result.deliveryFees, 170);
  assert.equal(result.itemQuantity, 3);
  assert.equal(result.completedCount, 1);
  assert.deepEqual(result.topProducts.map((p) => p.productId), ["p1", "p2"]);
});

test("empty report returns zero totals", () => {
  const result = summarizeOrders([]);
  assert.equal(result.grossSales, 0);
  assert.equal(result.averageOrderValue, 0);
  assert.equal(result.topProducts.length, 0);
});
