import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { reserveInventory, restoreInventory } from "../src/lib/server/inventory.ts";

const app = initializeApp({ projectId: "demo-swopno-shodagor" }, "inventory-tests");
const db = getFirestore(app);
test.after(async () => { await app.delete(); });

test("concurrent COD reservations cannot oversell simple product stock", async () => {
  const ref = db.collection("products").doc("inventory-" + randomUUID());
  await ref.set({ productType: "simple", status: "active", sku: "TEST-INV", price: 100, stockQuantity: 3, reservedQuantity: 0 });
  const reserveTwo = () => db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    const mutation = reserveInventory(snapshot.data(), { quantity: 2 });
    tx.update(ref, mutation.productPatch);
    return mutation;
  });

  const results = await Promise.allSettled([reserveTwo(), reserveTwo()]);
  assert.equal(results.filter((item) => item.status === "fulfilled").length, 1);
  assert.equal(results.filter((item) => item.status === "rejected").length, 1);
  const finalProduct = (await ref.get()).data();
  assert.equal(finalProduct.stockQuantity, 1);
  await ref.delete();
});

test("shared colour stock and separate size stock are decremented and restored independently", () => {
  const product = {
    productType: "variable", imageUrls: [],
    colors: [{ id: "navy", name: "Navy", price: 500, stockQuantity: 5, reservedQuantity: 0, sizes: [
      { id: "m", size: "M", sku: "NAVY-M", isActive: true },
      { id: "l", size: "L", sku: "NAVY-L", stockQuantity: 2, reservedQuantity: 0, isActive: true },
    ] }],
  };
  const shared = reserveInventory(product, { colorId: "navy", sizeId: "m", quantity: 2 });
  assert.equal(shared.inventory.type, "color");
  assert.equal(shared.productPatch.colors[0].stockQuantity, 3);
  const sharedRestored = restoreInventory({ ...product, ...shared.productPatch }, shared.inventory, 2);
  assert.equal(sharedRestored.colors[0].stockQuantity, 5);

  const independent = reserveInventory(product, { colorId: "navy", sizeId: "l", quantity: 1 });
  assert.equal(independent.inventory.type, "size");
  assert.equal(independent.productPatch.colors[0].stockQuantity, 5);
  assert.equal(independent.productPatch.colors[0].sizes[1].stockQuantity, 1);
  const restored = restoreInventory({ ...product, ...independent.productPatch }, independent.inventory, 1);
  assert.equal(restored.colors[0].sizes[1].stockQuantity, 2);
});
