"use client";

import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import { firebaseApp } from "@/lib/firebase/client";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

export async function uploadProductImage(file: File, folder = "gallery"): Promise<string> {
  if (!firebaseApp) throw new Error("Firebase configuration পাওয়া যায়নি।");\n  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;\n  if (!bucket) throw new Error("Netlify-তে NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET সেট করা হয়নি।");
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("JPG, PNG, WebP, AVIF অথবা GIF ছবি নির্বাচন করুন।");
  }
  if (file.size > MAX_IMAGE_BYTES) throw new Error("প্রতি ছবির সর্বোচ্চ আকার ৮ MB হতে পারবে।");

  const storage = getStorage(firebaseApp, bucket);
  const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80) || "image";
  const path = `products/${folder}/${crypto.randomUUID()}-${safeName}`;
  const imageRef = ref(storage, path);
  await uploadBytes(imageRef, file, { contentType: file.type, customMetadata: { originalName: file.name } });
  return getDownloadURL(imageRef);
}
