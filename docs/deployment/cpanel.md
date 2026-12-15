# cPanel deployment: Siyabah Yasmin

Target: the existing Ummah Host BD cPanel account. The GitHub Actions build creates a ready-to-upload ZIP artifact named `siyabah-cpanel-deploy` after all validation and production build steps pass.

## Protect existing sites

- The old WordPress/WooCommerce website on `swopnoshodagor.shop` is separate and must not be modified.
- Do not install this app in the old website's `public_html` directory.
- The new application root should be a separate folder in the cPanel account, outside `public_html`, for example `siyabah-app`.
- The intended application URL is `https://siyabah.shop/`. Do not change its document root or DNS until the host confirms that the Node.js application can be mapped to this domain without affecting `swopnoshodagor.shop`.

## Runtime

The cPanel account's Node.js selector showed `22.23.0` as recommended. The project and CI now target Node.js 22.23.0. The selected Node version must be available in the actual application selector.

cPanel's Node.js application uses Passenger. The startup filename is `app.js`. The deployment ZIP includes:
- `app.js` Passenger startup entry
- `package.json` with no root-level production dependencies
- `.next/standalone/` with the Next.js server and traced production dependencies
- `tmp/restart.txt` for Passenger restart signalling

The production build copies Next.js static assets and `public/` into the standalone bundle. The official Siyabah logo is included at `public/siyabah-logo.webp`.

## Prepare and download the deployment ZIP

GitHub Actions runs typecheck, lint, emulator-backed tests and the production build. Only after those steps succeed does it package and upload the ZIP artifact.

1. Open the successful `Validate development build` workflow run for the latest `feature/siyabah-rebrand` commit.
2. Under Artifacts, download `siyabah-cpanel-deploy`.
3. Extract the ZIP locally only if needed to inspect it. Upload the ZIP to a new cPanel application directory and extract it there.
4. Confirm that `app.js`, `package.json`, `.next/standalone/server.js` and `tmp/restart.txt` exist in the application root.

## cPanel application settings

After the ZIP is uploaded and the host confirms resource compatibility, create the Node.js application:

- Node.js version: `22.23.0`
- Application mode: `Production`
- Application root: `siyabah-app` (new folder outside `public_html`)
- Application URL: `siyabah.shop/` only after domain mapping has been confirmed
- Application startup file: `app.js`

The root `package.json` is intentionally minimal; the Next.js production dependencies are bundled under `.next/standalone/node_modules`. Do not run a full development dependency install in the cPanel application root.

## Environment variables and credentials

Set these in the Node.js application's Environment Variables panel. Never commit real values to GitHub or send them in chat.

Public Firebase web configuration:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID=swopno-shodagor`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Server-side Firebase Admin:
- `FIREBASE_PROJECT_ID=swopno-shodagor`
- `GOOGLE_APPLICATION_CREDENTIALS=/home/CPANEL_USERNAME/.secure/siyabah-firebase-admin.json`

Upload the Firebase service-account JSON to a private directory outside `public_html` and outside the public application directory, for example `/home/CPANEL_USERNAME/.secure/`. Set file permissions so only the cPanel account user can read it. The application already supports `GOOGLE_APPLICATION_CREDENTIALS`; this avoids putting a large service-account JSON value into a cPanel environment-variable field.

ImageKit:
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/swopnoshodagor`

Bootstrap:
- `ADMIN_BOOTSTRAP_SECRET` (temporary; remove and rotate after the one-time bootstrap)
- `ADMIN_BOOTSTRAP_EMAIL`

Do not set `PORT`; Passenger manages the application port.

## Account resource checks before first launch

The cPanel account usage snapshot was 3,764 MB of 5,000 MB (75%), leaving about 1,236 MB at that time. Recheck usage before upload. Also confirm with Ummah Host BD:

1. Passenger and Node.js 22.23.0 are enabled for this hosting plan.
2. The account's RAM, CPU, Entry Process, process count and inode limits are adequate for Next.js.
3. The application can run with the bundled standalone server and Passenger.
4. The `siyabah.shop` root domain can be mapped to this Node.js application.
5. The mapping will not change the existing `swopnoshodagor.shop` WordPress document root.
6. SSL is available for `siyabah.shop`.

## Important backend launch blocker

The Firebase project ID remains `swopno-shodagor` intentionally to preserve the existing backend configuration. The live Firestore rules were previously reported as deny-all. Do not accept live orders until Firestore rules, Firebase Admin credentials, Auth, ImageKit uploads and order/inventory transactions are verified on the cPanel deployment.

This guide and ZIP are deployment preparation, not proof of a successful live deployment. The cPanel app is considered deployed only after it starts under Passenger, serves the Siyabah homepage over HTTPS, and passes authenticated admin, media-upload, COD-order and order-tracking checks.
