import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const app = initializeApp({ projectId: "demo-swopno-shodagor" }, "pos-idempotency-tests");
const db = getFirestore(app);
test.after(async () => { await app.delete(); });

test("replaying the same POS request creates one sale and decrements stock once", async () => {
  const suffix = randomUUID();
  const productRef = db.collection("products").doc("pos-product-" + suffix);
  const requestRef = db.collection("posRequests").doc(randomUUID());
  await productRef.set({ productType: "simple", status: "active", price: 120, stockQuantity: 5, reservedQuantity: 0 });

  const submit = async () => {
    const candidateOrderRef = db.collection("orders").doc();
    return db.runTransaction(async (tx) => {
      const previous = await tx.get(requestRef);
      if (previous.exists) return previous.data().result;
      const product = await tx.get(productRef);
      const current = product.data();
      assert.ok(current.stockQuantity >= 1);
      const result = { orderId: candidateOrderRef.id, total: current.price };
      tx.update(productRef, { stockQuantity: current.stockQuantity - 1 });
      tx.create(candidateOrderRef, { source: "pos", status: "delivered", ...result });
      tx.create(requestRef, { result });
      return result;
    });
  };

  const [first, retry] = await Promise.all([submit(), submit()]);
  assert.equal(first.orderId, retry.orderId);
  assert.equal((await productRef.get()).data().stockQuantity, 4);
  const orders = await db.collection("orders").where("source", "==", "pos").get();
  assert.equal(orders.docs.filter((doc) => doc.id === first.orderId).length, 1);
  await Promise.all([productRef.delete(), requestRef.delete(), db.collection("orders").doc(first.orderId).delete()]);
});
