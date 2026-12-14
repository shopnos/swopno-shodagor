# Firestore data model

This is the application data contract. It is a design document until Firebase collections, trusted writes, indexes and Security Rules are implemented and tested.

## Product document: `products/{productId}`

Common fields: `id`, `slug`, `name`, `shortDescription`, `description`, `categoryId`, `categoryName`, `status`, `productType` (`simple` or `variable`), `featured`, `tags`, `imageUrls`, optional `videoUrl`, `createdAt`, `updatedAt`.

### Simple product
A simple product has no colour/size selectors. It uses parent-level `sku`, `price`, optional `salePrice`, `stockQuantity`, and `reservedQuantity`. Do not create child variation rows for it.

### Variable product
A variable product has no parent-level price or stock. It stores `colors[]`; each colour/design has `id`, `name`, optional `swatchImageUrl`, `imageUrls[]`, regular `price`, optional `salePrice`, a shared `stockQuantity` and `reservedQuantity`, and `sizes[]`.

Each size has `id`, `size`, an automatically generated unique `sku`, and `isActive`. A size may optionally define its own `stockQuantity` and `reservedQuantity`. If the size stock is omitted, that size uses the parent colour's shared stock pool. If a size stock is explicitly set to zero, that size is out of stock. Price and sale price are inherited from the colour; optional legacy size-level price fields are retained only for backward compatibility.

The shared colour stock is one pool used by every size that does not have a size-level stock override. It must never be counted once per size. When a size has its own stock override, that is a separate inventory pool and is not deducted from the colour pool. The storefront and future order/POS inventory service must resolve stock using the same rule.

Example:
```json
{
  "productType": "variable",
  "colors": [{
    "id": "navy",
    "name": "Navy Blue",
    "price": 950,
    "salePrice": 850,
    "stockQuantity": 12,
    "reservedQuantity": 0,
    "imageUrls": ["https://cdn.example.com/navy-main.jpg"],
    "sizes": [
      { "id": "navy-m", "size": "M", "sku": "SS-ABC12345-C01-S01", "isActive": true },
      { "id": "navy-l", "size": "L", "sku": "SS-ABC12345-C01-S02", "stockQuantity": 3, "reservedQuantity": 0, "isActive": true }
    ]
  }]
}
```

In this example, Navy M uses the shared colour stock of 12; Navy L has its own independent stock of 3. The shared pool is not multiplied by the number of sizes.

## Compatibility and migration

Existing records without `productType` must be read as `variable` during migration because the current catalog contract stores purchasable records in the variants subcollection. Do not silently classify old products as simple. Existing `products/{productId}/variants/{variantId}` records remain readable until a controlled migration maps each legacy `optionName` group to a colour and each legacy `size` record to a size-level SKU. Keep a stable mapping of old variant IDs to new colour/size IDs so historical order references remain valid.

New writes should use the new parent -> colour -> size shape. If legacy variant subcollections are still needed by old features, use an explicit dual-read adapter and migrate transactionally; do not maintain two independent stock sources.

## Optional product video

`videoUrl` is optional. Validate and normalize supported YouTube watch, youtu.be and embed URLs on the server before saving. Never render arbitrary iframe origins. If absent, omit the video gallery item.

## Other collections

| Collection | Purpose |
| --- | --- |
| `users` | Profiles; roles come from verified Auth claims, not editable profile fields. |
| `categories` | Hierarchical categories. |
| `orders` | COD orders with immutable line-item, price, customer and delivery snapshots. |
| `carts` | Optional signed-in customer cart. |
| `wishlists` | Customer saved product/SKU references. |
| `coupons` | Coupon rules and usage limits. |
| `reviews` | Product reviews and moderation. |
| `settings` | Public storefront settings separated from private operational settings. |
| `inventoryMovements` | Append-only stock adjustment, sale, return and reservation records. |
| `posSales` | POS transactions linked to inventory movements. |
| `importJobs` | CSV import state and row-level errors. |
| `auditLogs` | Append-only privileged action records. |
| `counters` | Server-managed counters. |
| `integrations` | Server-only provider configuration; never expose secrets to clients. |

## Integration settings

Store public enablement flags separately from provider credentials. Defaults: `bkashEnabled=false`, `smsEnabled=false`, `courierEnabled=false`, `fraudCheckerEnabled=false`. Secrets and API credentials must remain server-only. COD is the default checkout mode.

## Order and inventory invariants

- The browser never calculates authoritative totals or stock changes.
- Trusted server code re-reads price and stock, validates quantity, creates order snapshots and reserves/deducts inventory atomically.
- Every colour-size combination has an automatically generated unique SKU. Variable-product price is inherited from the colour; size stock is optional and inherits the colour stock pool when omitted.
- Variable products do not use parent-level price or stock. Simple products use the parent SKU, price and stock only.
- Shared colour stock is counted and mutated once, not once per size. A size-level stock override is an independent pool.
- POS and online orders share one stock mutation service.
- Returns and cancellations create explicit inventory movements.
- The development branch keeps `firestore.rules` deny-all. A separate proposal, `firestore.catalog.proposed.rules`, defines role-aware catalog access and is tested by `tests/firestore.rules.test.mjs`. Only active products/categories are publicly readable; catalog writes require `super_admin` or `manager` custom claims, and all other collections remain denied. The proposal is not deployed. Do not replace the Firebase project's current rules until the user explicitly approves deployment.


## Storefront read adapter

The development branch now includes `src/lib/catalog/firestore.ts` and the dynamic route `/products/[slug]`. The route queries only documents whose `status` is `active`. For variable products without the new embedded `colors[]` array, the adapter reads the legacy `variants` subcollection and groups rows by `optionName`, retaining each legacy variant document ID as the size/SKU ID.

This is a read-only compatibility layer. It does not write products, reserve stock, create orders, or migrate legacy documents. The public query will return data only after a reviewed Firestore Rules change permits public reads of active products. The current deny-all rules intentionally block it, so a permission-denied response is expected until rules are tested and deployed. Do not enable broad client reads or writes as a workaround.


## Security Rules test command

Run `npm run test:rules` to start the local Firestore Emulator and execute tests against `firestore.catalog.proposed.rules`. The CI workflow runs this suite before TypeScript, lint and production build. The emulator tests do not connect to or modify the live Firebase project. `firestore.rules` remains deny-all.


## Server-managed SKU index

New product creation reserves every SKU in `skuIndex/{sha256(sku)}` in the same trusted Firestore transaction that creates the product and audit event. This prevents two new product saves from claiming the same normalized SKU concurrently. The index is private server-managed data and is not readable or writable by browser clients. Before importing existing catalogue data, run a controlled migration to index legacy SKUs and resolve duplicates; the new-product endpoint cannot detect legacy SKUs that have not yet been indexed.
