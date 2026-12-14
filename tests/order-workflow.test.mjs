import assert from "node:assert/strict";
import test from "node:test";
import { canConfirmDelivery, canPackerTransition } from "../src/lib/server/order-workflow.ts";

test("packer can only move pending to processing and processing to shipped", () => {
  assert.equal(canPackerTransition("pending", "processing"), true);
  assert.equal(canPackerTransition("processing", "shipped"), true);
  assert.equal(canPackerTransition("pending", "shipped"), false);
  assert.equal(canPackerTransition("shipped", "delivered"), false);
  assert.equal(canPackerTransition("delivered", "pending"), false);
  assert.equal(canPackerTransition("cancelled", "processing"), false);
});

test("delivery confirmation is allowed only after shipment", () => {
  assert.equal(canConfirmDelivery("shipped"), true);
  for (const status of ["pending", "processing", "delivered", "cancelled", null, undefined]) {
    assert.equal(canConfirmDelivery(status), false);
  }
});
