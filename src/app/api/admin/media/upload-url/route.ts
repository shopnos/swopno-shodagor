import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/avif", "image/gif",
  "video/mp4", "video/webm", "video/quicktime",
]);
const ALLOWED_FOLDERS = new Set([
  "gallery", "swatches", "color-gallery", "product-gallery", "videos",
]);

export async function POST(request: Request) {
  try {
    const decoded = await verifyAdminRequest(request);
    if (decoded.role !== "super_admin" && decoded.role !== "manager") {
      return NextResponse.json({ error: "আপনার মিডিয়া আপলোডের অনুমতি নেই।" }, { status: 403 });
    }

    const body = await request.json().catch(() => null) as {
      contentType?: unknown; size?: unknown; mediaType?: unknown; folder?: unknown;
    } | null;
    if (!body || typeof body.contentType !== "string" ||
        typeof body.size !== "number" || !Number.isSafeInteger(body.size)) {
      return NextResponse.json({ error: "ফাইলের তথ্য সঠিক নয়।" }, { status: 400 });
    }

    const contentType = body.contentType.toLowerCase();
    const mediaType = contentType.startsWith("image/") ? "image" :
      contentType.startsWith("video/") ? "video" : "";
    if (!ALLOWED_TYPES.has(contentType) || !mediaType ||
        (body.mediaType && body.mediaType !== mediaType)) {
      return NextResponse.json({ error: "এই ফাইল ফরম্যাট সমর্থিত নয়।" }, { status: 415 });
    }

    const limit = mediaType === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (body.size <= 0 || body.size > limit) {
      return NextResponse.json({
        error: mediaType === "video"
          ? "ভিডিও সর্বোচ্চ ১০০ MB হতে পারবে।"
          : "ছবি সর্বোচ্চ ৮ MB হতে পারবে।",
      }, { status: 413 });
    }

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, "");
    if (!privateKey || !publicKey || !urlEndpoint) {
      return NextResponse.json({
        error: "ImageKit সেটআপ সম্পূর্ণ হয়নি। Netlify-তে IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY ও IMAGEKIT_URL_ENDPOINT যাচাই করুন।",
      }, { status: 503 });
    }

    const token = randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 30 * 60;
    const signature = createHmac("sha1", privateKey)
      .update(token + expire)
      .digest("hex");
    const folderInput = typeof body.folder === "string" ? body.folder : "gallery";
    const folder = ALLOWED_FOLDERS.has(folderInput) ? folderInput : "gallery";

    return NextResponse.json({
      token,
      expire,
      signature,
      publicKey,
      urlEndpoint,
      folder: `/products/${folder}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    if (message === "UNAUTHENTICATED") {
      return NextResponse.json({ error: "Admin account দিয়ে সাইন ইন করুন।" }, { status: 401 });
    }
    if (message === "EMAIL_NOT_VERIFIED") {
      return NextResponse.json({ error: "Admin account-এর ইমেইল যাচাই করুন।" }, { status: 403 });
    }
    console.error("ImageKit upload authentication failed:", message);
    return NextResponse.json({ error: "নিরাপদ আপলোড অনুমতি তৈরি করা যায়নি।" }, { status: 500 });
  }
}
