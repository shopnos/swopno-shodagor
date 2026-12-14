import assert from "node:assert/strict";
import test from "node:test";
import { getCatalogPrice, getCatalogStock } from "../src/lib/storefront/catalog-summary.ts";

test("simple product summary uses sale price and available stock", () => {
  const product = { productType: "simple", price: 900, salePrice: 750, stockQuantity: 8, reservedQuantity: 3 };
  assert.equal(getCatalogPrice(product), 750);
  assert.equal(getCatalogStock(product), 5);
});

test("variable product shared colour stock is counted once across sizes", () => {
  const product = {
    productType: "variable",
    colors: [{ price: 900, stockQuantity: 7, reservedQuantity: 2, sizes: [
      { size: "M", isActive: true },
      { size: "L", isActive: true },
      { size: "XL", isActive: false },
    ] }],
  };
  assert.equal(getCatalogPrice(product), 900);
  assert.equal(getCatalogStock(product), 5);
});

test("variable product sums independent size stock and ignores inactive sizes", () => {
  const product = {
    productType: "variable",
    colors: [{ price: 1000, sizes: [
      { size: "M", price: 950, salePrice: 850, stockQuantity: 4, reservedQuantity: 1, isActive: true },
      { size: "L", price: 900, stockQuantity: 3, reservedQuantity: 1, isActive: true },
      { size: "XL", price: 800, stockQuantity: 10, isActive: false },
    ] }],
  };
  assert.equal(getCatalogPrice(product), 850);
  assert.equal(getCatalogStock(product), 5);
});
