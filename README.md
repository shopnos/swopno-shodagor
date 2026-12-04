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
- [ ] Automated build and type-check verification
- [ ] Firebase client/server configuration
- [ ] Authentication and role-based access control
- [ ] Product, variant and inventory data model
- [ ] Cart, COD checkout and order management
- [ ] Admin dashboard
- [ ] CSV validation and import workflow
- [ ] Netlify preview deployment

No production Firebase credentials, API keys, payment credentials or customer data belong in source control. Keep secrets in environment variables and hosting-provider secret settings.
