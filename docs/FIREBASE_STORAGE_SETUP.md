# Firebase Storage is not used by the current media uploader

Firebase Storage was not activated because this Firebase project is on the Spark plan and the console requires Blaze to create/use its Storage bucket.

The staging implementation now uses Cloudflare R2 for product images and videos. Do not create a Firebase Storage bucket, add `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, or deploy `storage.rules` for this project.

See [R2_MEDIA_SETUP.md](./R2_MEDIA_SETUP.md) for the Cloudflare bucket, API token, CORS, public media domain, and Netlify environment setup.

Firestore rules are separate. Do not deploy Firestore rules as part of media storage setup.
