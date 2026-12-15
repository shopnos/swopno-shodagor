import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { createImageKitSignature, validateImageKitMedia, isAllowedImageKitVideoDuration, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "../src/lib/server/imagekit.ts";

test("ImageKit signature uses SHA-1 HMAC over token plus expiry", () => {
  const key = "test-private-key";
  const token = "test-upload-token";
  const expire = 1_800_000_000;
  const expected = createHmac("sha1", key).update(token + expire).digest("hex");
  assert.equal(createImageKitSignature(key, token, expire), expected);
});

test("ImageKit media validation accepts supported image and video sizes", () => {
  assert.deepEqual(validateImageKitMedia("image/webp", MAX_IMAGE_BYTES), { valid: true, mediaType: "image" });
  assert.deepEqual(validateImageKitMedia("video/mp4", MAX_VIDEO_BYTES), { valid: true, mediaType: "video" });
});

test("ImageKit media validation rejects unsupported formats, empty files and oversized media", () => {
  assert.deepEqual(validateImageKitMedia("application/pdf", 100), { valid: false, reason: "unsupported" });
  assert.deepEqual(validateImageKitMedia("image/jpeg", 0), { valid: false, reason: "invalid-size" });
  assert.deepEqual(validateImageKitMedia("image/jpeg", MAX_IMAGE_BYTES + 1), { valid: false, reason: "too-large" });
  assert.deepEqual(validateImageKitMedia("video/mp4", MAX_VIDEO_BYTES + 1), { valid: false, reason: "too-large" });
});

test("server-side ImageKit video duration validation enforces the 30-second maximum", () => {
  assert.equal(isAllowedImageKitVideoDuration(1), true);
  assert.equal(isAllowedImageKitVideoDuration(30), true);
  assert.equal(isAllowedImageKitVideoDuration(30.01), false);
  assert.equal(isAllowedImageKitVideoDuration(31), false);
  assert.equal(isAllowedImageKitVideoDuration(0), false);
  assert.equal(isAllowedImageKitVideoDuration(Number.NaN), false);
  assert.equal(isAllowedImageKitVideoDuration("30"), false);
});
