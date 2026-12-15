"use client";

import { auth } from "@/lib/firebase/client";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);

type UploadAuthResponse = {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  urlEndpoint: string;
  folder: string;
  error?: string;
};

type ImageKitUploadResponse = { url?: string; fileId?: string; name?: string; message?: string };

async function getVideoDuration(file: File): Promise<number> {
  const video = document.createElement("video");
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<number>((resolve, reject) => {
      video.preload = "metadata";
      video.onloadedmetadata = () => resolve(video.duration);
      video.onerror = () => reject(new Error("ভিডিওর দৈর্ঘ্য যাচাই করা যায়নি।"));
      video.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadProductMedia(file: File, folder = "gallery"): Promise<string> {
  const mediaType = file.type.startsWith("video/") ? "video" : "image";
  const allowed = mediaType === "video" ? ALLOWED_VIDEO_TYPES : ALLOWED_IMAGE_TYPES;
  const limit = mediaType === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;

  if (!allowed.has(file.type)) {
    throw new Error(mediaType === "video"
      ? "MP4, WebM অথবা MOV ভিডিও নির্বাচন করুন।"
      : "JPG, PNG, WebP, AVIF অথবা GIF ছবি নির্বাচন করুন।");
  }
  if (file.size <= 0 || file.size > limit) {
    throw new Error(mediaType === "video"
      ? "ভিডিওর সর্বোচ্চ আকার ১০০ MB হতে পারবে।"
      : "প্রতি ছবির সর্বোচ্চ আকার ৮ MB হতে পারবে।");
  }
  if (mediaType === "video") {
    const duration = await getVideoDuration(file);
    if (!Number.isFinite(duration) || duration <= 0 || duration > 30) {
      throw new Error("পণ্যের ভিডিও সর্বোচ্চ ৩০ সেকেন্ড হতে পারবে।");
    }
  }

  const user = auth?.currentUser;
  if (!user) throw new Error("প্রথমে Admin account দিয়ে সাইন ইন করুন।");
  if (!user.emailVerified) throw new Error("Admin account-এর ইমেইল যাচাই করুন।");

  const token = await user.getIdToken();
  const authResponse = await fetch("/api/admin/media/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ contentType: file.type, size: file.size, mediaType, folder }),
    cache: "no-store",
  });
  const authParams = await authResponse.json().catch(() => ({})) as UploadAuthResponse;
  if (!authResponse.ok) {
    throw new Error(authParams.error ?? "আপলোডের অনুমতি পাওয়া যায়নি।");
  }

  const form = new FormData();
  form.append("file", file);
  form.append("fileName", file.name);
  form.append("publicKey", authParams.publicKey);
  form.append("token", authParams.token);
  form.append("expire", String(authParams.expire));
  form.append("signature", authParams.signature);
  form.append("folder", authParams.folder);
  form.append("useUniqueFileName", "true");

  const uploadResponse = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    body: form,
  });
  const uploaded = await uploadResponse.json().catch(() => ({})) as ImageKitUploadResponse;
  if (!uploadResponse.ok || !uploaded.url) {
    throw new Error(uploaded.message ?? `ImageKit আপলোড ব্যর্থ হয়েছে (HTTP ${uploadResponse.status})।`);
  }

  if (mediaType === "video") {
    if (!uploaded.fileId) {
      throw new Error("ImageKit file ID পাওয়া যায়নি; ভিডিওর দৈর্ঘ্য যাচাই করা সম্ভব নয়।");
    }
    const verificationResponse = await fetch("/api/admin/media/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ fileId: uploaded.fileId }),
      cache: "no-store",
    });
    const verification = await verificationResponse.json().catch(() => ({})) as { error?: string; valid?: boolean };
    if (!verificationResponse.ok || verification.valid !== true) {
      throw new Error(verification.error ?? "ভিডিওর দৈর্ঘ্য সার্ভারে যাচাই করা যায়নি।");
    }
  }

  return uploaded.url;
}
