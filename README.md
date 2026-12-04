# স্বপ্ন সওদাগর

Bangladesh-focused, Bengali-first e-commerce platform with a mobile-first storefront and administration experience.

## Current development branch

`setup/development-environment`

The existing production WooCommerce website is separate and must not be modified as part of this project.

## Technology

- Next.js 16.5.0 (App Router)
- React 19.3.1
- TypeScript
- Tailwind CSS 4
- Firebase planned for authentication, Firestore and storage
- Netlify planned for deployment

## Local development

Requirements: Node.js 22 or later and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Current status

- [x] Initial Next.js application structure
- [x] Bengali mobile-first storefront landing page
- [x] Automated build and type-check verification
- [x] Firebase browser SDK setup (waits for project web-app config)
- [x] Firebase email/password client helpers, Bengali login/registration/password-reset pages and email-verification flow (not deployed)
- [x] Firebase Authentication Console setup guide
- [x] Firebase auth session provider and account page (client-side experience only)
- [ ] Owner: enable Firebase Email/Password provider in Console and add Web App configuration to the approved hosting environment
- [ ] Configure trusted server-side role-claim assignment
- [ ] Complete server-verified role-based access control and role-aware Firestore Rules
- [x] Initial product, category and variant TypeScript data contracts
- [ ] Firestore collections, indexes and secure rules
- [ ] Cart, COD checkout and order management
- [ ] Admin dashboard
- [ ] CSV validation and import workflow
- [ ] Netlify preview deployment

No production Firebase credentials, API keys, payment credentials or customer data belong in source control. Keep secrets in environment variables and hosting-provider secret settings.
