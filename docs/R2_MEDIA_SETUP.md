# ImageKit media storage setup
> Note: Filename is legacy; this project uses **ImageKit** (not Cloudflare R2) and **Ummah Host BD cPanel** (not Netlify).
> 
The admin uploader requests short-lived upload authentication from the Next.js server. The browser uploads files directly to ImageKit. The ImageKit private key is never sent to the browser or committed to Git.

## Required cPanel Node.js environment variables

Set these as cPanel Node.js environment variables for the staging deployment first:

- `IMAGEKIT_PUBLIC_KEY`: ImageKit public API key.
- `IMAGEKIT_PRIVATE_KEY`: ImageKit private API key. Mark this value as a secret.
- `IMAGEKIT_URL_ENDPOINT`: URL endpoint, for example `https://ik.imagekit.io/your_imagekit_id`.

Do not prefix the private key with `NEXT_PUBLIC_` and never commit it to Git.

## Upload security and limits

- Only verified `super_admin` and `manager` accounts can request upload authentication.
- Authentication signatures are generated server-side and expire after 30 minutes.
- Images: JPEG, PNG, WebP, AVIF, GIF; application limit 8 MB each.
- Videos: MP4, WebM, MOV; application limit 100 MB each.
- Files are placed under `/products/` in ImageKit, in purpose-specific folders.
- The returned ImageKit URL is saved with the product draft.

The application limits do not override ImageKit account or plan limits. Confirm the current account's storage, bandwidth, and video-processing quotas in the ImageKit dashboard before bulk uploads. Product video files should be kept below 30 seconds as per the store's media requirements.
