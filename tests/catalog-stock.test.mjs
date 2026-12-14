import assert from "node:assert/strict";
import test from "node:test";
import { getAvailableColorSizeStock } from "../src/lib/catalog/validation.ts";

test("a size without an override shares the colour stock pool", () => {
  assert.equal(
    getAvailableColorSizeStock(
      { stockQuantity: 10, reservedQuantity: 2 },
      { stockQuantity: undefined, reservedQuantity: undefined },
    ),
    8,
  );
});

test("a size override uses its own stock and reservation", () => {
  assert.equal(
    getAvailableColorSizeStock(
      { stockQuantity: 10, reservedQuantity: 2 },
      { stockQuantity: 3, reservedQuantity: 1 },
    ),
    2,
  );
});

test("an explicit zero size override means out of stock, not inheritance", () => {
  assert.equal(
    getAvailableColorSizeStock(
      { stockQuantity: 10, reservedQuantity: 0 },
      { stockQuantity: 0, reservedQuantity: 0 },
    ),
    0,
  );
});

test("legacy size stock remains an independent override", () => {
  assert.equal(
    getAvailableColorSizeStock(
      { stockQuantity: undefined, reservedQuantity: undefined },
      { stockQuantity: 4, reservedQuantity: 1 },
    ),
    3,
  );
});
