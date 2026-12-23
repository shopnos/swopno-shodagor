# Firebase Storage is not used by the current media uploader

Firebase Storage was not activated because this Firebase project is on the Spark plan and the console requires Blaze to create/use its Storage bucket.

The staging implementation now uses **ImageKit** for product images and videos. Do not create a Firebase Storage bucket, add `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, or deploy `storage.rules` for this project.

See [R2_MEDIA_SETUP.md](./R2_MEDIA_SETUP.md) for the **ImageKit** configuration and **Ummah Host BD cPanel** environment variables.

Firestore rules are separate. Do not deploy Firestore rules as part of media storage setup.
