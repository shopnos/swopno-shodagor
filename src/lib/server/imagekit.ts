import { createHmac } from "node:crypto";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const MAX_VIDEO_DURATION_SECONDS = 30;

export function isAllowedImageKitVideoDuration(duration: unknown): duration is number {
  return typeof duration === "number" && Number.isFinite(duration) && duration > 0 && duration <= MAX_VIDEO_DURATION_SECONDS;
}
export const ALLOWED_MEDIA_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/avif", "image/gif",
  "video/mp4", "video/webm", "video/quicktime",
]);

export function validateImageKitMedia(contentType: string, size: number): { valid: true; mediaType: "image" | "video" } | { valid: false; reason: "unsupported" | "invalid-size" | "too-large" } {
  const mediaType = contentType.startsWith("image/") ? "image" : contentType.startsWith("video/") ? "video" : null;
  if (!mediaType || !ALLOWED_MEDIA_TYPES.has(contentType)) return { valid: false, reason: "unsupported" };
  if (!Number.isSafeInteger(size) || size <= 0) return { valid: false, reason: "invalid-size" };
  if (size > (mediaType === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES)) return { valid: false, reason: "too-large" };
  return { valid: true, mediaType };
}

export function createImageKitSignature(privateKey: string, token: string, expire: number): string {
  return createHmac("sha1", privateKey).update(token + expire).digest("hex");
}
