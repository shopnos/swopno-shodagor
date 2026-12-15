# Firestore client and server access model

## Current production policy

`firestore.rules` intentionally denies every browser/client read and write for every role, including Super Admin. This is deliberate: the current application is designed to access business data through authenticated Next.js Route Handlers using Firebase Admin SDK. Admin SDK calls run only on the server and bypass Firestore Security Rules.

Do not mistake a successful Admin SDK diagnostic for a successful client-rules test. The Live Firebase Admin Diagnostic confirms service-account connectivity and temporary Admin SDK CRUD only.

## Application access boundaries

- Public storefront catalog reads: `GET /api/store/products` and `GET /api/store/products/[slug]`; the server returns only active/published catalog fields.
- COD order creation: `POST /api/orders`; server validates product, price, quantity, delivery zone and stock, then writes order and inventory state transactionally.
- Customer order tracking: `GET /api/orders/track`; server verifies the supplied tracking details and returns a restricted order view.
- Admin catalog, order, POS, staff, reports, integrations and settings operations: authenticated server routes verify Firebase ID token, verified email and role claim before using Admin SDK.
- Product media upload: the server issues short-lived ImageKit upload signatures only to verified Super Admin and Manager users.

## Rules deployment status

- Live project rules are intentionally deny-all.
- `firestore.catalog.proposed.rules` is an older proposal for browser-readable catalog data. It is not deployed and is not the current access design.
- CI runs emulator tests against both the proposal and the actual deny-all rules. The deny-all suite checks anonymous, customer, packer, manager and super_admin contexts.
- Keep deny-all rules until all required access is served by server routes and route-level authorization tests pass. If a future feature needs direct browser Firestore access, design a separate narrow rule set and test it before deployment.
- No Firebase Security Rules were deployed or modified in the live project by this work.

## Live release acceptance

Before launch, test the actual Netlify preview for public catalog APIs, unauthenticated and authenticated order submissions, customer tracking, every admin route, role escalation attempts, and unauthorized media upload. A CI emulator pass does not replace these hosted tests.
