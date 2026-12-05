# Cloudflare R2 media storage setup

The admin uploader uses short-lived S3-compatible presigned PUT URLs. Files upload directly from the browser to R2; the R2 secret key never reaches the browser. Firebase Storage is not required.

## Required Netlify environment variables

Set these on the staging branch deploy context first:

- `R2_ACCOUNT_ID`: Cloudflare account ID.
- `R2_ACCESS_KEY_ID`: R2 API token access key ID.
- `R2_SECRET_ACCESS_KEY`: R2 API token secret access key (secret).
- `R2_BUCKET_NAME`: exact R2 bucket name.
- `R2_PUBLIC_BASE_URL`: public custom-domain base URL for the bucket, without a trailing slash (for example, `https://media.swopnoshodagor.shop`).

Never add the secret key to a `NEXT_PUBLIC_*` variable or commit it to Git.

## Cloudflare setup

1. Create an R2 bucket.
2. Create an R2 API token scoped only to Object Read & Write for this bucket.
3. For staging only, enable the bucket's public R2.dev subdomain and use the exact URL Cloudflare displays as `R2_PUBLIC_BASE_URL`. R2.dev is rate-limited and is not the production delivery endpoint. For production, configure a custom domain such as `media.swopnoshodagor.shop` only after checking the current DNS provider; do not change existing nameservers or unrelated DNS records.
4. In the bucket CORS policy, allow the exact staging origin `https://swopno-shodagor.netlify.app` (and add the production origin only when production is ready), method `PUT`, request header `Content-Type`, and expose `ETag`.
5. Add the five variables above to Netlify's staging branch context and redeploy.

Example CORS policy (replace origins with the exact domains in use):

```json
[
  {
    "AllowedOrigins": ["https://swopno-shodagor.netlify.app"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

## Upload limits

- Images: JPEG, PNG, WebP, AVIF, GIF; maximum 8 MB each.
- Videos: MP4, WebM, MOV; maximum 100 MB each.
- Admin roles: only verified `super_admin` and `manager` accounts can request upload URLs.
- Presigned upload URLs expire after 15 minutes.
- Files are written under `products/`; the resulting public URL is saved with the product draft.

R2 does not transcode video or automatically optimize images. Prepare optimized images before upload; a later media-processing service can be added without changing the product form's stored URL fields. R2 storage, operations, and any optional Cloudflare services remain subject to their current quotas and terms.
