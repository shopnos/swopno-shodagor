import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { reserveInventory } from "../src/lib/server/inventory.ts";

const app = initializeApp({ projectId: "demo-swopno-shodagor" }, "multi-item-checkout-tests");
const db = getFirestore(app);
test.after(async () => { await app.delete(); });

test("multi-item checkout reserves all products in one transaction", async () => {
  const suffix = randomUUID();
  const first = db.collection("products").doc("cart-a-" + suffix);
  const second = db.collection("products").doc("cart-b-" + suffix);
  const order = db.collection("orders").doc("cart-order-" + suffix);
  await first.set({ productType: "simple", status: "active", price: 100, stockQuantity: 5, reservedQuantity: 0 });
  await second.set({ productType: "simple", status: "active", price: 200, stockQuantity: 4, reservedQuantity: 0 });

  await db.runTransaction(async (tx) => {
    const a = await tx.get(first);
    const b = await tx.get(second);
    const reserveA = reserveInventory(a.data(), { quantity: 2 });
    const reserveB = reserveInventory(b.data(), { quantity: 2 });
    tx.update(first, reserveA.productPatch);
    tx.update(second, reserveB.productPatch);
    tx.create(order, { items: [{ productId: first.id, quantity: 2 }, { productId: second.id, quantity: 2 }] });
  });

  assert.equal((await first.get()).data().stockQuantity, 3);
  assert.equal((await second.get()).data().stockQuantity, 2);
  assert.equal((await order.get()).exists, true);
  await Promise.all([first.delete(), second.delete(), order.delete()]);
});

test("multi-item checkout does not decrement any stock if one cart line is unavailable", async () => {
  const suffix = randomUUID();
  const first = db.collection("products").doc("cart-c-" + suffix);
  const second = db.collection("products").doc("cart-d-" + suffix);
  const order = db.collection("orders").doc("cart-order-" + suffix);
  await first.set({ productType: "simple", status: "active", price: 100, stockQuantity: 5, reservedQuantity: 0 });
  await second.set({ productType: "simple", status: "active", price: 200, stockQuantity: 1, reservedQuantity: 0 });

  await assert.rejects(db.runTransaction(async (tx) => {
    const a = await tx.get(first);
    const b = await tx.get(second);
    const reserveA = reserveInventory(a.data(), { quantity: 2 });
    const reserveB = reserveInventory(b.data(), { quantity: 2 });
    tx.update(first, reserveA.productPatch);
    tx.update(second, reserveB.productPatch);
    tx.create(order, { items: [] });
  }), /OUT_OF_STOCK/);

  assert.equal((await first.get()).data().stockQuantity, 5);
  assert.equal((await second.get()).data().stockQuantity, 1);
  assert.equal((await order.get()).exists, false);
  await Promise.all([first.delete(), second.delete()]);
});
