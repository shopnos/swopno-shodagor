"use client";

import { auth } from "@/lib/firebase/client";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);

type UploadUrlResponse = { uploadUrl: string; publicUrl: string; method: "PUT"; headers: Record<string, string> };

export async function uploadProductMedia(file: File, folder = "gallery"): Promise<string> {
  const mediaType = file.type.startsWith("video/") ? "video" : "image";
  const allowed = mediaType === "video" ? ALLOWED_VIDEO_TYPES : ALLOWED_IMAGE_TYPES;
  const limit = mediaType === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (!allowed.has(file.type)) {
    throw new Error(mediaType === "video" ? "MP4, WebM অথবা MOV ভিডিও নির্বাচন করুন।" : "JPG, PNG, WebP, AVIF অথবা GIF ছবি নির্বাচন করুন।");
  }
  if (file.size <= 0 || file.size > limit) {
    throw new Error(mediaType === "video" ? "ভিডিওর সর্বোচ্চ আকার ১০০ MB হতে পারবে।" : "প্রতি ছবির সর্বোচ্চ আকার ৮ MB হতে পারবে।");
  }
  const user = auth?.currentUser;
  if (!user) throw new Error("প্রথমে Admin account দিয়ে সাইন ইন করুন।");
  const token = await user.getIdToken();
  const response = await fetch("/api/admin/media/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fileName: file.name, contentType: file.type, size: file.size, mediaType, folder }),
  });
  const result = await response.json().catch(() => ({})) as UploadUrlResponse & { error?: string };
  if (!response.ok) throw new Error(result.error ?? "আপলোডের অনুমতি পাওয়া যায়নি।");
  const upload = await fetch(result.uploadUrl, { method: result.method, headers: result.headers, body: file });
  if (!upload.ok) throw new Error(`ফাইল আপলোড ব্যর্থ হয়েছে (HTTP ${upload.status})। R2 Bucket-এর CORS সেটিং পরীক্ষা করুন।`);
  return result.publicUrl;
}
