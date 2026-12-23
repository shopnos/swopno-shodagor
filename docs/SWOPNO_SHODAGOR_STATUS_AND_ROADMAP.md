# Swopno Shodagor — Project Status and Roadmap
Updated: 2026-12-15
> **Status Update (2026-12-23):**
> - Brand: **Siyabah Yasmin (`https://siyabah.shop`)**
> - Hosting target: **Ummah Host BD cPanel** (Node.js / Passenger; **Netlify** is dropped)
> - Media provider: **ImageKit** (**Cloudflare R2** and **Firebase Storage** are dropped)
> - Live Firestore rules remain deny-all pending reviewed approval.

## Scope and non-negotiable constraints
- Product: Swopno Shodagor, Bangladesh-focused, Bengali-first, mobile-first e-commerce.
- Planned stack: Next.js App Router + Tailwind, Firebase Authentication + Firestore + Admin SDK, Ummah Host BD cPanel hosting (Node.js / Passenger), ImageKit media.
- Initial checkout: Cash on Delivery only. bKash, SMS and courier providers remain disabled until separately configured.
- The existing WooCommerce site at swopnoshodagor.shop must not be modified.
- Do not deploy or merge the current feature branch to production until the identity, hosting target, security rules and hosted end-to-end tests are reconciled.

## Verified completed work
- Next.js application routes exist for storefront home/shop/product, cart, COD checkout, order tracking, login, registration and password reset.
- Admin routes exist for dashboard, products, orders, packer, POS, inventory, reports, profit/loss, staff, integrations and storefront settings.
- Product model supports simple and variable products, including colour/design and size variations.
- Server-side Admin SDK routes exist for product/order/admin operations; browser clients do not receive service-account credentials.
- CSV import/export, inventory transaction logic, POS idempotency, order workflow and report calculation tests are present.
- Email/password registration, email verification, login and password reset flows are implemented.
- Firestore Rules emulator tests are included in CI. The deployed Firestore rules file remains deny-all pending an explicit reviewed deployment.
- Direct image/video upload UI and ImageKit signed-upload code are present. The code enforces image/video MIME and size limits and a 30-second video duration limit.
- GitHub Actions Live Firebase Admin Diagnostic passed on 2026-12-15: Admin SDK connection, temporary Firestore create/read/update/delete, verified test-account lookup, sign-in and ID-token verification all passed.
- The separate Firebase Admin Safe Bridge passed, but it is currently read-only and only inspects Authentication user details.
- Latest validation workflow passed on commit dd69e3def61d7f5dcc673d4cd674b92f364c8e5d0fd9878a802bb73a7aef6090. POS idempotency workflow also passed.

## Important unresolved discrepancies / blockers
1. The active branch is named `feature/siyabah-rebrand`; its README currently brands the app as “Siyabah Yasmin” and points to siyabah.shop. This conflicts with the agreed Swopno Shodagor product identity and must be corrected before launch.
2. The active feature branch is 464 commits ahead and 2 commits behind `main`; it is also 106 commits ahead of `setup/development-environment`. Do not merge blindly. Review the branch history and select a deliberate integration strategy.
3. Repository documentation is inconsistent about hosting: the agreed target was Netlify, while the current README describes cPanel and says deployment is unconfirmed.
4. Media documentation is inconsistent: the active uploader code uses ImageKit, while another setup document refers to Cloudflare R2. No live upload has yet been confirmed. Firebase Storage was not enabled because the project is on Spark and the console requires Blaze.
5. The current `firestore.rules` intentionally denies all client reads/writes. The successful live diagnostic used Firebase Admin SDK, which bypasses Firestore Rules. It does not prove customer storefront or browser access works.
6. The Admin Safe Bridge is read-only. It is not yet a general Firebase operations interface. No arbitrary write operation should be exposed; add narrowly scoped, auditable actions only when needed.
7. Hosted end-to-end verification is outstanding: product creation/media upload, customer COD checkout, order tracking, concurrent stock reservation, POS, packer/delivery transitions, reports, and staff/role permissions.
8. Hosting environment variables, real media credentials, domain mapping, deployment branch and production deployment status have not been independently verified in this audit.

## Remaining work, in execution order
### Phase 1 — Reconcile project identity and deployment baseline
- Restore Swopno Shodagor branding across README, metadata, logos, visible copy and deployment documentation.
- Finalize Ummah Host BD cPanel (Node.js / Passenger) hosting documentation; Netlify is dropped.
- Review branch divergence and establish one protected integration branch. Do not force-push or merge the 464-commit divergence blindly.

### Phase 2 — Complete Firebase administration safely
- Extend the read-only bridge only with specific, least-privilege operations required by the app (for example, inspect a user, inspect bootstrap state, or assign a supported role after explicit approval).
- Keep every privileged operation auditable and scoped. Never expose service-account JSON or unrestricted arbitrary Firestore writes.
- Review the live project configuration, current owner/bootstrap state, custom claims and required indexes.
- Review and test Firestore Rules against the actual client access matrix before any deployment. Keep deny-all rules until those tests pass.

### Phase 3 — Resolve media storage
- Use ImageKit and remove contradictory code/docs.
- Confirm plan quotas and configure secrets in the chosen hosting environment.
- Test direct image upload, colour swatch/gallery upload and short product video upload from the Admin UI.

### Phase 4 — End-to-end commerce and operations
- Test customer registration/email verification and sign-in.
- Test product publishing, variations, price/stock display and cart.
- Test COD checkout, delivery fee rules, order tracking and stock reservation under concurrent orders.
- Test POS duplicate submission, packer status transitions, delivery/COD confirmation, inventory and audit logs.
- Test staff roles, integration toggles, storefront settings, CSV import/export and reports.

### Phase 5 — Release readiness
- Run all CI and emulator tests on the chosen release branch.
- Verify hosting environment variables, deployment preview and domain routing.
- Complete owner-approved live smoke tests, then deploy only after explicit release approval.

## Current assessment
The project has a substantial working codebase and automated checks, but it is not production-ready. Build and the current Firebase Admin diagnostic are green; client Firestore access, real media upload, hosted end-to-end workflows, project branding, branch integration and final hosting deployment remain open.
