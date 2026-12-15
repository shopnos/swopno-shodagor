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
- Node.js 22.23.0 target for the current cPanel compatibility assessment

## Local development

Requirements: Node.js 22.x and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deployment target

The intended hosting target is the user's existing Ummah Host BD cPanel account using its Node.js Application / Passenger feature. Deployment is **not yet confirmed**. Before production launch, verify account resource limits, SSH access, Passenger startup behavior, Next.js production build compatibility, available disk space and domain/subdomain mapping.

Netlify is not used for the new deployment target. cPanel compatibility must pass before the application is launched.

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


## Live Firebase diagnostic (manual)

The manual GitHub Actions workflow `.github/workflows/firebase-live-diagnostic.yml` tests the Firebase Admin SDK against the configured Firebase project. It creates one uniquely named document under `_diagnostics/firebase-live-tests/runs`, reads and updates it, then deletes it and verifies cleanup. It also signs in a verified Email/Password test account and checks its ID token with Firebase Admin Auth, including revocation checking.

Before running it, add these four **Actions secrets** in GitHub:
`Settings → Secrets and variables → Actions → New repository secret`

| Secret name | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Entire contents of the downloaded Firebase service-account JSON file |
| `FIREBASE_WEB_API_KEY` | Web app's Firebase API key from Firebase project settings |
| `FIREBASE_TEST_ADMIN_EMAIL` | Email address of an existing verified Email/Password test account |
| `FIREBASE_TEST_ADMIN_PASSWORD` | Password for that test account |

The workflow targets Firebase project ID `swopno-shodagor`. Do not commit the service-account JSON, paste it into chat, or put it in a normal repository variable. The API key is not an Admin credential, but it is stored as an Actions secret here to keep the setup in one place.

To run: open **Actions → Live Firebase Admin Diagnostic → Run workflow**, select `feature/siyabah-rebrand`, enter `RUN` in the confirmation field, and start the workflow. The test account must have Email/Password sign-in enabled and a verified email address. This diagnostic checks token validity and verified-email status; it does not independently prove the application's Super Admin role/authorization rules.

The Admin SDK uses privileged server credentials and bypasses Firestore Security Rules. This diagnostic does not modify Firestore Rules, IAM, users, or business collections. Its only Firestore write is the temporary diagnostic document, which the workflow attempts to delete even if a later test fails. Check the run log to confirm the cleanup step passed.
