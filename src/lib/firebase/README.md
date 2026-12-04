# Firebase client setup

The browser SDK is initialized only when all required public web-app settings are present.

1. In Firebase Console, open the `swopno-shodagor` project.
2. Register a Web App if one does not already exist.
3. Copy its Firebase web configuration into the matching `NEXT_PUBLIC_FIREBASE_*` environment variables.
4. Add the same variables to the Netlify site environment before deploying a connected preview.

The Firebase web configuration is not a server secret, but it must be paired with correctly configured Firebase Security Rules and Authentication. Never place service-account JSON, private keys, payment credentials, or courier API secrets in `NEXT_PUBLIC_*` variables.

The app currently exports nullable `auth` and `db` values. Callers must check that Firebase is configured before using them. Firebase Authentication and Firestore rules still need to be configured in the Firebase Console before real customer or admin data is enabled.

Cloud Storage is intentionally not initialized in this stage. Its billing and availability requirements must be checked before enabling product image uploads.
