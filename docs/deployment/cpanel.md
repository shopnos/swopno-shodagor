# cPanel deployment plan (Siyabah Yasmin)

Target: the existing Ummah Host BD cPanel account, in a separate Node.js application root and mapped to siyabah.shop only after the provider confirms resource compatibility.

## Important safety rules

- Do not install the Next.js application inside `public_html`.
- Do not change the existing WordPress/WooCommerce document root, DNS or files until a separate application mapping is confirmed.
- Do not upload `node_modules`; use the cPanel Node.js application's virtual environment and its npm install action.
- Do not paste service-account JSON or private keys into GitHub.

## Repository build

The app uses Node.js 24.18.0 (see `.nvmrc`) and Next.js standalone output. Run:

```bash
npm install
npm run lint
npm run typecheck
npm run build
```

The build script runs `next build` and then `scripts/prepare-cpanel.mjs`, which copies `.next/static` and `public` into `.next/standalone`.

The cPanel Passenger startup filename is `app.js`. It loads `.next/standalone/server.js`.

## cPanel application settings (only after provider approval)

- Node.js version: 24.18.0, if the provider confirms Passenger support for this version.
- Application mode: Production.
- Application root: a new folder outside `public_html`, for example `siyabah-app`.
- Application URL: `siyabah.shop` only after the host confirms domain mapping will not replace the existing website unexpectedly.
- Startup file: `app.js`.
- Environment: set Firebase public config, Firebase Admin credentials and ImageKit secrets through the cPanel environment-variable interface.

## Current blockers to resolve before launch

1. cPanel disk usage was reported as 3,764 MB of 5,000 MB, leaving about 1,236 MB. Confirm available disk and inode limits.
2. Obtain the account's RAM, CPU, Entry Process and process limits.
3. Confirm Passenger and Node.js 24.18.0 compatibility with the hosting provider.
4. Confirm SSH/Terminal and build-command support.
5. Confirm whether the domain can be mapped to the Node.js application while the old WordPress site remains untouched.
6. Verify Firebase Firestore rules and server credentials before any live order or inventory test.

This document is a deployment plan, not proof that the cPanel host has passed the compatibility test.
