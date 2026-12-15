# Firebase Storage status

Firebase Storage is not used by the current Swopno Shodagor implementation. The Firebase project remains on the Spark plan and Storage bucket setup was not activated.

The selected media provider is ImageKit. See [IMAGEKIT_MEDIA_SETUP.md](./IMAGEKIT_MEDIA_SETUP.md) for signed upload configuration, application limits and live acceptance tests.

Do not enable Firebase Storage or upgrade Firebase billing as part of this setup without a separate owner decision. Firestore Rules are independent of product-media storage.
