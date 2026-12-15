# Siyabah Yasmin

Bangladesh-focused, Bengali-first e-commerce platform for **Siyabah Yasmin** at [https://siyabah.shop](https://siyabah.shop).

## Repository and branches

- Branding and cPanel deployment work: `feature/siyabah-rebrand`
- Previous development baseline: `setup/development-environment`
- Safety snapshot before rebranding: `backup/pre-siyabah-rebrand-2026-12-15`

The existing WordPress/WooCommerce website on `swopnoshodagor.shop` is separate and must not be modified.

## Technology

- Next.js 16.5.0 (App Router)
- React 19.3.1
- TypeScript and Tailwind CSS 4
- Firebase Authentication, Firestore and Firebase Admin SDK
- ImageKit for product media
- Node.js 24.18.0 target for the current cPanel compatibility assessment

## Local development

Requirements: Node.js 24.x and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deployment target

The intended hosting target is the user's existing Ummah Host BD cPanel account using its Node.js Application / Passenger feature. Deployment is **not yet confirmed**. Before production launch, verify account resource limits, SSH access, Passenger startup behavior, Next.js production build compatibility, available disk space and domain/subdomain mapping.

Netlify is no longer the intended deployment target. The old `netlify.toml` file is retained temporarily until the cPanel deployment path is validated and then can be removed.

## Backend identifiers

The current Firebase project ID remains `swopno-shodagor` intentionally to preserve the existing backend configuration and data. This is an internal technical identifier, not the public store brand. Do not create or switch Firebase projects without an explicit migration plan.

## Security and environment

- Keep Firebase Admin service-account JSON and all private keys outside source control.
- Set server secrets only in the hosting provider's environment variables.
- Review and deploy Firestore security rules only after the rules and role-based access paths have been tested.
- The currently deployed Firestore rules were previously reported as deny-all; live database functionality must be verified before launch.

## Verification

Run:

```bash
npm run lint
npm run typecheck
npm run build
npm run test:catalog
npm run test:reports
npm run test:csv
npm run test:order-workflow
npm run test:imagekit
```

Emulator-backed tests additionally require Firebase Emulator Suite.
