# Firebase Storage setup for product images

The product image uploader is implemented, but it remains inactive until a Storage bucket exists and its rules are deployed.

## Required console step

1. Open the Firebase Console for project `swopno-shodagor`.
2. Open Build → Storage and create the project's default bucket.
3. Copy the exact bucket name shown by Firebase. Do not guess it from the project ID.
4. In Netlify, add `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` with that exact bucket name for the staging branch deploy context (and other contexts only when intentionally deploying there).
5. Redeploy the staging branch.

## Deploy Storage rules

From a trusted local checkout of this repository, on branch `setup/development-environment`, run:

```bash
firebase deploy --only storage --project swopno-shodagor
```

Review `storage.rules` before deployment. It permits public reads of product images and allows uploads only for signed-in users whose Firebase custom claim is `super_admin` or `manager`. Each image must be under 8 MB and use JPEG, PNG, WebP, AVIF, or GIF.

Do not deploy Firestore rules as part of this step. The existing Firestore rules are intentionally deny-all and are outside this Storage-only deployment.

## Upload behavior

The admin product form accepts multiple main product images, multiple images per color/design, and a swatch image. Files are limited to 8 MB each. Uploaded files are stored below `products/` and their download URLs are saved with the product draft.
