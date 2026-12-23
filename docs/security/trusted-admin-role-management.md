# Trusted Admin and Role Management Design

Status: partial implementation on the development branch only. Not deployed.
Last reviewed: 2026-12-05.

## Security requirements

- Firebase Authentication proves identity; it does not grant administrative authority.
- Roles are stored only in signed Firebase ID token custom claims.
- The browser must never be able to set or modify role claims.
- Firestore client access remains denied until role-aware rules are implemented and tested.
- Every privileged server endpoint verifies the Firebase ID token and checks the required claim.
- Never expose Firebase Admin credentials, bootstrap secrets, or private keys to browser code, Git, or chat.

## Proposed architecture

Use Next.js Node.js API routes running on Ummah Host BD cPanel (Passenger) as the trusted server-side boundary and Firebase Admin SDK only inside those functions. Keep the Firebase project on Spark while validating this option. The Admin SDK service-account credential, Firebase project ID, and one-time bootstrap secret must be configured as cPanel server-side environment variables. They must not use NEXT_PUBLIC_ prefixes.

The initial Super Admin bootstrap is implemented at `POST /api/admin/bootstrap` and is designed to be one-time and fail closed:
1. Require a valid Firebase ID token from a verified email account.
2. Require a high-entropy bootstrap secret supplied through a server-side secret header.
3. Confirm that no Super Admin has already been provisioned.
4. Verify the requested account UID and email match the authenticated token.
5. Assign the super_admin custom claim using the Admin SDK.
6. Record a server-side audit event and permanently disable further bootstrap.
7. Return no credential or secret in the response.

After bootstrap, role changes must require an authenticated caller whose verified token already contains super_admin. The server must allow only the known roles: manager, packer, customer. It must not allow a manager or packer to grant roles, and it must not allow an administrator to remove or demote the final Super Admin without an explicit recovery design.

## Role permissions

- super_admin: full administration, user-role management, catalog, orders, inventory, POS and settings.
- manager: catalog, orders, inventory and reports as explicitly scoped; cannot grant roles or change security settings.
- packer: assigned order packing and fulfillment fields only; cannot change prices, stock, roles or settings.
- customer: own profile, own cart and own orders only; no access to administrative collections.

## Firestore rules

The current deny-all rules remain in place. Before enabling any client access:
- use request.auth.token.role (or a single agreed custom-claim key) for authorization;
- validate ownership for customer documents;
- prevent clients from writing role claims, prices, stock balances, order totals or audit records;
- test allow and deny cases with the Firebase Emulator Suite;
- keep privileged writes behind server-side functions.

## Billing and operational constraints

Next.js Node.js API routes running on Ummah Host BD cPanel (Passenger) and Firebase Admin SDK are a candidate to avoid Firebase Cloud Functions' Blaze requirement. This is not a guarantee of zero cost. Confirm current cPanel Node.js / Passenger resource limits, function execution limits and secure environment-variable support before deployment. Do not enable Firebase Blaze or any paid service without explicit owner approval.

## Implemented on the development branch

- `src/lib/server/firebase-admin.ts` initializes Firebase Admin using server-only environment variables and verifies revoked Firebase ID tokens.
- `POST /api/admin/bootstrap` reserves a single bootstrap owner, requires a verified email, checks the one-time secret, sets the `super_admin` custom claim and writes an audit event.
- `POST /api/admin/products` accepts only `super_admin` or `manager`, validates the submitted product on the server, saves it as a draft and writes an audit event.
- SKU uniqueness for new products is enforced through a server-managed `skuIndex` collection in the same Firestore transaction as the product save. Existing legacy SKUs must be indexed before importing overlapping catalogue records.
- `src/lib/catalog/admin-api.ts` provides browser adapters for the two endpoints. The Add Product component still needs to be placed in a routed Admin page and wired to `createAdminProduct`.

## Required hosting configuration

Set these as server-side environment variables in the hosting provider. Do not add them to Git, a `NEXT_PUBLIC_` variable, or browser code:

- `FIREBASE_PROJECT_ID=swopno-shodagor`
- `FIREBASE_SERVICE_ACCOUNT_JSON`: the complete service-account JSON, stored as a secret.
- `ADMIN_BOOTSTRAP_SECRET`: a random one-time secret of at least 32 characters.
- `ADMIN_BOOTSTRAP_EMAIL`: the exact verified Firebase email address permitted to claim the first Super Admin role.

The public Firebase web configuration remains separate and is still needed for browser sign-in. After configuring the server variables and deploying a protected preview, the owner signs in with a verified Firebase account and calls the bootstrap adapter once. Sign out and sign in again afterward so the browser receives the new custom claim. Remove or rotate `ADMIN_BOOTSTRAP_SECRET` immediately after successful bootstrap.

## Limitations and safety status

These endpoints are code only until a preview deployment has the environment variables configured. They have not been tested against the owner's Firebase project. The role-assignment endpoint/UI, Admin dashboard route, product edit/archive flow, legacy SKU indexing migration, and automated endpoint integration tests are not implemented. The Firestore deny-all rules remain active and must not be relaxed until all access paths are reviewed and tested. No Firebase Rules or billing settings were changed.
