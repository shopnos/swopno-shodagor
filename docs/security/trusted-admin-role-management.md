# Trusted Admin and Role Management Design

Status: design approved for implementation on the development branch only.
Last reviewed: 2026-12-05.

## Security requirements

- Firebase Authentication proves identity; it does not grant administrative authority.
- Roles are stored only in signed Firebase ID token custom claims.
- The browser must never be able to set or modify role claims.
- Firestore client access remains denied until role-aware rules are implemented and tested.
- Every privileged server endpoint verifies the Firebase ID token and checks the required claim.
- Never expose Firebase Admin credentials, bootstrap secrets, or private keys to browser code, Git, or chat.

## Proposed architecture

Use Netlify Functions as the trusted server-side boundary and Firebase Admin SDK only inside those functions. Keep the Firebase project on Spark while validating this option. The Admin SDK service-account credential, Firebase project ID, and one-time bootstrap secret must be configured as Netlify server-side environment variables. They must not use NEXT_PUBLIC_ prefixes.

The initial Super Admin bootstrap must be one-time and fail closed:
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

Netlify Functions and Firebase Admin SDK are a candidate to avoid Firebase Cloud Functions' Blaze requirement. This is not a guarantee of zero cost. Confirm current Netlify plan limits, function execution limits and secure environment-variable support before deployment. Do not enable Firebase Blaze or any paid service without explicit owner approval.

## Current implementation status

This document is an architecture plan, not a deployed security boundary. No Admin SDK endpoint, service-account secret, bootstrap endpoint, role assignment UI, role-aware Firestore rules, or Emulator tests are implemented yet. The Firestore deny-all rules must not be relaxed until these controls are implemented and verified.
