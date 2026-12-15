# Swopno Shodagor

Bangladesh-focused, Bengali-first, mobile-first e-commerce platform for **স্বপ্ন সওদাগর**.

## Repository and branch strategy

- Protected integration baseline: `setup/development-environment`
- Current release-preparation work: `feature/swopno-shodagor-release-prep`
- Source feature branch: `feature/siyabah-rebrand`
- Safety snapshot: `backup/pre-siyabah-rebrand-2026-12-15`

The source feature branch is 465 commits ahead and 2 commits behind `main`, and 107 commits ahead of `setup/development-environment`. The histories have diverged from `main`. Do not merge this branch into `main` directly. Integrate through a reviewed pull request to `setup/development-environment`; do not merge until its checks and deployment preview are reviewed.

The existing WordPress/WooCommerce website at `swopnoshodagor.shop` is separate and must not be modified.

## Technology

- Next.js App Router, React, TypeScript and Tailwind CSS
- Firebase Authentication, Firestore and Firebase Admin SDK
- Netlify for hosting the Next.js application
- ImageKit for product and brand media
- Cash on Delivery (COD) as the initial checkout method

## Local development

Requirements: Node.js 22.x and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Hosting target

The agreed hosting target is the existing Netlify project:

- Netlify site: https://swopno-shodagor.netlify.app/
- Repository: `shopnos/swopno-shodagor`
- Integration/release branch: `setup/development-environment` (verify the Netlify production-branch setting before merging)
- Build command: `npm run build`
- Publish directory: `.next`

Netlify's maintained Next.js OpenNext adapter supports the App Router, SSR, Route Handlers and server-side functions. Netlify detects and configures this automatically for supported Next.js versions. Do not use the old cPanel/Passenger package workflow for this project.

The application has not been declared production-ready by this repository update. A successful CI build is not proof that the latest code is deployed. Verify the Netlify deploy preview, environment variables and runtime smoke tests before release.

## Firebase

- Project ID: `swopno-shodagor`
- Keep the existing project and data. Do not create a replacement project or migrate collections without a separate approved plan.
- Firebase Admin credentials and private keys must remain in server-only environment variables / GitHub Actions secrets.
- The live Firestore rules file intentionally remains deny-all. Do not deploy broader rules until all application access paths and role tests pass.

## Environment variables

Public Firebase web configuration (Netlify build and runtime contexts):
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID=swopno-shodagor`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Server-only Firebase Admin:
- `FIREBASE_PROJECT_ID=swopno-shodagor`
- `FIREBASE_SERVICE_ACCOUNT_JSON`
- `ADMIN_BOOTSTRAP_SECRET` (temporary, remove/rotate after one-time bootstrap)
- `ADMIN_BOOTSTRAP_EMAIL`

ImageKit (server-only private key):
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY` (mark as secret)
- `IMAGEKIT_URL_ENDPOINT`

Set variables in Netlify Project configuration → Environment variables. Runtime server variables must be available to Functions as well as Builds; do not put secrets in `netlify.toml` or any `NEXT_PUBLIC_` variable. Redeploy after changing environment variables.

## Verification

```bash
npm run test:rules
npm run test:catalog
npm run test:catalog-summary
npm run test:inventory
npm run test:reports
npm run test:csv
npm run test:order-workflow
npm run test:pos-idempotency
npm run test:checkout-cart
npm run test:imagekit
npm run typecheck
npm run lint
npm run build
```

The Firestore emulator tests do not connect to or modify the live Firebase project. The live Admin diagnostic uses privileged Admin SDK credentials and bypasses Firestore Security Rules; it is a connectivity and Admin SDK test, not a client-rules test.

## Safety

- Do not change `swopnoshodagor.shop`, its DNS, WordPress files or WooCommerce database.
- Do not merge to `main` or deploy production before the release checklist is complete.
- Do not activate Firebase Blaze, paid integrations or paid media plans without owner approval.
