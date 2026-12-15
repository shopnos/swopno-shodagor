# Firebase Authentication setup

Project: `swopno-shodagor`

This guide is for the project owner to enable Email/Password authentication in Firebase Console. No Console setting is changed by committing these files.

## 1. Enable the provider

1. Open Firebase Console and select project `swopno-shodagor`.
2. Open **Build → Authentication**.
3. Select **Get started** if prompted.
4. Open **Sign-in method** (or **Sign-in providers**).
5. Select **Email/Password**.
6. Enable the Email/Password provider and save.
7. Do not enable email-link/passwordless sign-in unless the application is updated for it.

## 2. Register the Web App

1. Open Project settings → General.
2. In Your apps, add a Web app if one does not already exist.
3. Use the app nickname `Swopno Shodagor Web`.
4. Register the app. Firebase will show the web configuration.
5. Keep the configuration available for the hosting environment setup. Do not commit private service-account keys or Admin SDK credentials.

The browser SDK values expected by this repository are:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

The expected project ID is `swopno-shodagor`. The remaining values must be copied exactly from the Firebase Web App configuration; do not guess them.

## 3. Authorized domains

In Authentication → Settings → Authorized domains, add only the domains actually used by the approved deployment, such as the eventual Netlify preview domain and the approved staging domain. Do not add arbitrary domains.

## 4. Current application behavior

- Email/password registration creates a Firebase Authentication account.
- Registration sends an email verification link and signs the new session out.
- Login is allowed only after the email is verified.
- Password reset uses Firebase's password-reset email.
- New registrations do not receive an administrative role.
- A missing role claim is treated as no administrative permission.
- Firestore rules remain deny-all until role-aware rules have been reviewed and tested.

## 5. Not yet enabled or deployed

- Firebase Console provider configuration has not been changed by this repository work.
- Web App configuration has not yet been added to any hosting environment.
- The first Super Admin is assigned through the one-time server bootstrap. Super Admin can assign Manager, Packer or Customer roles through the authenticated Admin staff route or the explicitly confirmed GitHub Actions Firebase Admin Operations workflow. Super Admin role assignment is not exposed through the general role-change workflow.
- Firestore collections and role-aware security rules are not deployed.
- No production domain or existing WooCommerce site is changed.
