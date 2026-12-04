# Netlify staging deployment

This repository is a Next.js App Router application. Netlify's current Next.js runtime supports the App Router, Route Handlers, server rendering, and server-side API routes. Netlify detects Next.js and installs/manages its runtime automatically; do not add or pin `@netlify/plugin-nextjs` unless a later compatibility issue specifically requires it.

## Safety boundary

- Connect only the `shopnos/swopno-shodagor` repository.
- Keep `main` as the production branch.
- Use `setup/development-environment` as a branch deploy for staging.
- Do not change the live WooCommerce domain or its DNS.
- Do not deploy Firebase rules from this repository during initial hosting setup. `firestore.rules` remains deny-all; `firestore.catalog.proposed.rules` is a proposal for later review and emulator testing only.
- Do not enable paid Firebase billing as part of Netlify setup.

## Netlify project settings

1. In Netlify, choose **Add new project → Import an existing project** and connect GitHub.
2. Select `shopnos/swopno-shodagor`.
3. Leave the production branch as `main`. Do not change the production branch to the development branch.
4. In branch deployment settings, enable branch deploys for `setup/development-environment` (or enable all branches if the UI does not offer a specific-branch selector).
5. Use the repository's `netlify.toml` settings:
   - Build command: `npm run build`
   - Publish directory: `.next`
   - Node.js: `24.12.0` (also recorded in `.nvmrc`)
6. Save the project. The first build will run when Netlify starts the branch deployment. Do not attach the existing custom domain.

## Environment variables

Set these in **Site configuration → Environment variables** for the staging branch/deploy context. Do not put actual values in GitHub, source files, chat, or `.env.example`.

Firebase Web App public configuration:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Server-only Firebase Admin and one-time owner bootstrap:
- `FIREBASE_PROJECT_ID`
- `FIREBASE_SERVICE_ACCOUNT_JSON` (the service-account JSON as a single JSON value; never prefix it with `NEXT_PUBLIC_`)
- `ADMIN_BOOTSTRAP_EMAIL` (the verified Firebase Authentication email allowed to claim the first Super Admin role)
- `ADMIN_BOOTSTRAP_SECRET` (a randomly generated secret of at least 32 characters)

The service-account key must be stored only in Netlify's encrypted environment-variable settings. Never commit it or paste it into a support chat. Restrict the service account's IAM permissions to what the application needs. After the one-time Super Admin bootstrap succeeds, remove or rotate `ADMIN_BOOTSTRAP_SECRET` immediately.

Firebase Authentication Email/Password must be enabled by the project owner before login and registration can work. The Firestore deny-all rules currently block client catalog reads and writes; do not loosen or deploy rules until the proposed rules and the full access model have been reviewed and explicitly approved.

Environment variable changes require a new deploy to take effect. Add variables to the staging deploy context, not production, for the first deployment.

## First staging verification

After Netlify reports a successful branch deploy:
1. Open the generated `*.netlify.app` branch-deploy URL, not the custom production domain.
2. Verify the home page and responsive layout.
3. Verify login, registration, password reset, and the account page only after Firebase Web config and Email/Password auth are configured.
4. Verify admin bootstrap only after the owner has intentionally configured all server-only variables.
5. Treat product reads/writes as unavailable until Firestore rules and data access have been explicitly approved and deployed.
6. Record any failed build or runtime errors before proceeding.

A successful Netlify build does not mean the app is production-ready. Checkout is still a preview; order creation, server-side stock reservation, payment integrations, and courier integrations require separate implementation and testing.

## References

- [Netlify: Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
- [Netlify: Framework setup](https://docs.netlify.com/start/framework-setup/)
