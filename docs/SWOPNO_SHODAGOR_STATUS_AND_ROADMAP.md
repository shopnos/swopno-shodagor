# Swopno Shodagor — Project Status and Roadmap
Updated: 2026-12-15

## Scope and constraints
- Product: Swopno Shodagor, Bengali-first, mobile-first e-commerce for Bangladesh.
- Stack: Next.js App Router + Tailwind, Firebase Authentication + Firestore + Admin SDK, Netlify hosting.
- Initial checkout: COD only. bKash, SMS and courier providers remain disabled until configured.
- Existing WooCommerce site at `swopnoshodagor.shop` must remain untouched.
- No production merge/deploy until hosted preview, credentials, rules, and end-to-end tests are verified.

## Completed in the release-preparation branch
- Created `feature/swopno-shodagor-release-prep` from the current feature work. The source branch and the `main` branch were not rewritten.
- Restored Swopno Shodagor name in README, storefront/admin fallbacks, metadata and default storefront settings. Removed the old Siyabah logo asset and cPanel-only scripts.
- Restored Netlify build configuration: `netlify.toml`, `next build`, publish directory `.next`, Node 22.23.0. Removed standalone/cPanel packaging from CI. Netlify's current Next.js adapter supports App Router and Route Handlers; see `docs/deployment/netlify.md`.
- Chose ImageKit as the sole media provider. Existing Admin forms support direct product, colour-swatch, gallery and brand-image uploads plus short video uploads. Added a single ImageKit setup guide and deprecated conflicting R2/Firebase Storage instructions.
- Added Firebase Admin Operations workflow with read-only user/bootstrap/collection inspection and explicitly confirmed role assignment for manager, packer or customer. It never grants or changes Super Admin. Role changes are auditable and revoke target refresh tokens.
- Ran the Admin Operations workflow successfully against the live project. It confirmed the one-time Admin bootstrap document exists and is complete. This inspection did not change Firebase data.
- Live Firebase Admin Diagnostic passed on the release branch: Admin SDK initialization, temporary Firestore create/read/update/delete, Auth sign-in, user lookup and ID token verification passed.
- Added emulator tests against the actual production `firestore.rules` deny-all policy for anonymous, customer, packer, manager and super_admin contexts. Kept the older proposed catalog rules separate and undeployed.
- Existing tests cover catalog stock inheritance, checkout transactions, inventory, CSV round trips, order workflow, POS idempotency, reports and ImageKit signature/file validation.
- The prior source-branch production build and POS tests passed. A fresh full CI run for the latest release-preparation commit is pending; check Actions before calling this branch validated.

## Branch integration findings
- Repository default branch: `main`.
- `feature/siyabah-rebrand` / release-preparation ancestry is 465 commits ahead and 2 commits behind `main`; the histories are divergent.
- Release-preparation branch is 107 commits ahead of `setup/development-environment` and 0 behind it at the time of comparison.
- Therefore the safe integration target is a reviewed pull request to `setup/development-environment`, not a direct merge to `main`. Do not force-push or rewrite either branch.
- Netlify site known from prior setup: `https://swopno-shodagor.netlify.app/`. The Netlify dashboard's current production branch and environment-variable scopes still require verification; no Netlify settings were changed by these Git commits.

## Remaining blockers and limits
1. Latest release-preparation CI build and all newly added emulator tests must finish successfully.
2. Firebase Admin Operations has a successful read-only bootstrap inspection. Its role-change path is implemented but has not been run against a real target account; do not change any user's role without a specific instruction.
3. Live Firestore rules remain deny-all. This is intentional because business data is accessed through authenticated Next.js server routes using Admin SDK. Admin SDK tests bypass Firestore Rules. Do not deploy the old catalog proposal.
4. ImageKit credentials are not confirmed in Netlify. The Admin upload UI has not yet completed a real preview upload. The 30-second duration check currently runs in the browser; server-side media-duration enforcement remains a hardening task before treating it as a strict security guarantee.
5. Netlify dashboard production branch, Build/Functions environment variable scopes, deploy preview and live runtime have not been independently verified in this audit.
6. Hosted end-to-end tests remain outstanding: product create/edit/publish, media upload, customer COD order, tracking, concurrent stock reservation, POS, packer/delivery transitions, reports, role boundaries and integration toggles.
7. The Netlify deploy target is prepared in code, but no production deployment was initiated. The old WooCommerce site was not touched.

## Remaining work, in execution order
### 1. Finish branch and branding reconciliation
- Confirm latest CI is green.
- Review the release-preparation pull request to `setup/development-environment`.
- Confirm the Netlify dashboard's production branch and deploy-preview behavior before merging.

### 2. Finish Firebase Admin and authorization
- Keep the Admin Operations workflow limited to specific auditable tasks.
- Run the role-change workflow only when a target email and role are explicitly specified.
- Test each Next.js server route for anonymous, customer, packer, manager and super_admin authorization.
- Keep production Firestore rules deny-all unless a feature is deliberately moved to direct browser Firestore access and has a separate reviewed rule set.

### 3. Complete ImageKit media acceptance
- Configure ImageKit public/private keys and URL endpoint in Netlify Build and Functions contexts.
- Test image, swatch, multiple gallery and video upload from the deploy preview.
- Add server-side video-duration verification and delete/reject videos over 30 seconds before production launch.
- Confirm ImageKit quotas for the expected catalog and traffic.

### 4. Complete hosted commerce tests
- Verify registration, email verification and login.
- Verify product publication, variation selection, prices, stock and cart.
- Verify COD checkout, delivery fee, tracking and concurrent stock reservation.
- Verify POS idempotency, packer workflow, delivery confirmation, inventory, audit logs, staff roles, settings, CSV and reports.

### 5. Release
- Verify all CI/emulator tests and the Netlify deploy preview.
- Confirm required environment variables and domain routing.
- Obtain owner release approval before production merge/deploy.

## Current assessment
The code baseline and Firebase Admin connectivity are substantially improved. Branding and Netlify configuration have been reconciled in the release branch; scoped Admin operations and deny-all rules tests are in place. The project is not production-ready until latest CI, Netlify configuration, ImageKit credentials/upload, server-side video validation and hosted end-to-end tests are complete.
