# Firestore data model

This document defines the initial application data contract. It is a planning artifact until Firebase Authentication, trusted server operations, Firestore indexes and Security Rules are implemented and reviewed.

## Collections

| Collection | Document purpose |
| --- | --- |
| `users` | Customer/admin profile; authorization comes from verified Auth claims, not editable profile fields. |
| `products` | Parent product, SEO fields, category reference, status and gallery. |
| `products/{productId}/variants` | Purchasable SKU for one colour/design and one size. |
| `categories` | Hierarchical product categories. |
| `orders` | COD order, customer/address snapshots, totals, shipping and status history. |
| `carts` | Optional signed-in customer cart. |
| `wishlists` | Customer saved product/variant references. |
| `coupons` | Coupon rules, validity and usage limits. |
| `reviews` | Customer product reviews and moderation status. |
| `settings` | Public storefront settings separated from private operational settings. |
| `inventoryMovements` | Append-only stock adjustment, sale, return and reservation records. |
| `posSales` | Point-of-sale transactions linked to inventory movements. |
| `importJobs` | CSV import status, validation summary and row-level errors. |
| `auditLogs` | Append-only record of privileged administrative actions. |
| `counters` | Server-managed order/reference counters where required. |
| `integrations` | Server-only integration configuration; never expose provider secrets to clients. |

## Product and variant rules

- A product document represents the parent item and is not itself a purchasable SKU.
- Each variant document represents exactly one combination of colour/design and size.
- Every variant has a unique SKU, selling price in integer BDT, stock quantity, reserved quantity, active state and optional image URLs.
- The product's `variantCount` is a denormalized display field and must be maintained by trusted server code.
- SKU uniqueness must be checked by trusted server code using a dedicated SKU index/registry or transaction-safe strategy. A client-side check is not sufficient.
- A product is purchasable only when its status is active and at least one active variant has available stock, unless a future explicit back-order policy is enabled.

## Order and inventory invariants

- The browser must never be trusted to calculate final prices, discounts, delivery charges or order totals.
- A trusted server operation must re-read product/variant prices and stock, validate coupon and shipping rules, create the order snapshot and reserve/deduct inventory atomically.
- Order line items store immutable snapshots of product name, variant name, SKU, image, unit price, quantity and line total. Later product edits must not rewrite historical orders.
- Inventory adjustments must create corresponding `inventoryMovements` records with reason, quantity delta, actor and timestamp.
- POS and online orders must use the same inventory source and trusted stock mutation logic.
- Cancellation, refusal, return and refund workflows must release or restore stock through explicit inventory movements, not by silently editing quantities.

## Security boundaries

- Keep the existing Firestore deny-all rules until complete authenticated rules are ready.
- Customer profile fields are not proof of role. Admin/manager/packer privileges must be based on verified Firebase Auth custom claims and checked by trusted server code.
- Customers may read only their own private records. Public product/category reads may be opened only for active published records.
- Clients must not directly write order totals, stock quantities, inventory movements, role claims, audit logs, counters or integration secrets.
- Never deploy permissive test rules to production.
- Cloud Functions or another trusted server environment may require a Firebase billing-plan change. Do not enable billing or deploy paid services without explicit owner approval.

## Implementation status

The TypeScript catalog contracts and basic variant input validation helper exist in `src/types/catalog.ts` and `src/lib/catalog/validation.ts`. This document does not mean the collections or rules have been deployed to Firebase.
