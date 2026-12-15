# Netlify deployment

## Approved target

- Netlify site: https://swopno-shodagor.netlify.app/
- Git repository: `shopnos/swopno-shodagor`
- Integration branch: `setup/development-environment`
- Release work: `feature/swopno-shodagor-release-prep`

The production branch shown in the Netlify dashboard must be confirmed before merging. Do not change the production branch or deploy production as part of this preparation work. Use a deploy preview from the release-preparation pull request first.

## Build

The repository uses Next.js App Router and Netlify's maintained Next.js OpenNext adapter. Netlify detects the Next.js framework and configures the adapter automatically. Do not add a static SPA fallback, do not set `output: "export"`, and do not use the old cPanel standalone package process.

- Build command: `npm run build`
- Publish directory: `.next`
- Node.js: `22.23.0` (also pinned by `.nvmrc`)

Netlify's current documentation confirms App Router, SSR, Route Handlers and server functions are supported by its Next.js adapter. See https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/.

## Required environment variables

Set in Netlify Project configuration → Environment variables. Server-only values must be available to both Builds and Functions/runtime. Never place secrets in `netlify.toml`, source files or variables beginning with `NEXT_PUBLIC_`.

Public Firebase Web App configuration:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID=swopno-shodagor`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Server-only Firebase Admin:
- `FIREBASE_PROJECT_ID=swopno-shodagor`
- `FIREBASE_SERVICE_ACCOUNT_JSON` (secret)
- `ADMIN_BOOTSTRAP_SECRET` (temporary secret; remove/rotate after one-time bootstrap)
- `ADMIN_BOOTSTRAP_EMAIL`

ImageKit:
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY` (secret)
- `IMAGEKIT_URL_ENDPOINT`

Do not copy real secret values into GitHub files, commits, issue comments or chat. Confirm deploy-context scopes for Production, Deploy Previews and Branch deploys. After changing environment variables, trigger a new deploy because build/runtime functions receive the new values only on a new deploy.

## Release sequence

1. Confirm the Netlify production branch in the dashboard; do not guess from an old setup.
2. Open a pull request from `feature/swopno-shodagor-release-prep` to `setup/development-environment`.
3. Wait for all GitHub checks and inspect the Netlify deploy preview.
4. Verify the public homepage, login, product API, COD order API, order tracking, Admin authorization and media upload.
5. Verify that the preview is connected to Firebase project `swopno-shodagor` and the intended ImageKit account.
6. Only merge/deploy after explicit release approval.

The existing WooCommerce site at `swopnoshodagor.shop` is separate and must not be changed. A successful GitHub build or a Netlify deploy preview is not, by itself, proof that the production site is ready.
