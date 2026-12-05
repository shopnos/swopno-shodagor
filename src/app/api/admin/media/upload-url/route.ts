import { createHash, createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "image/avif": "avif", "image/gif": "gif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
};

function awsEncode(value: string) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}
function hmac(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value).digest();
}
function signingKey(secret: string, date: string) {
  const dateKey = hmac(`AWS4${secret}`, date);
  const regionKey = hmac(dateKey, "auto");
  const serviceKey = hmac(regionKey, "s3");
  return hmac(serviceKey, "aws4_request");
}

export async function POST(request: Request) {
  try {
    const decoded = await verifyAdminRequest(request);
    if (decoded.role !== "super_admin" && decoded.role !== "manager") {
      return NextResponse.json({ error: "আপনার মিডিয়া আপলোডের অনুমতি নেই।" }, { status: 403 });
    }

    const body = await request.json().catch(() => null) as { fileName?: unknown; contentType?: unknown; size?: unknown; mediaType?: unknown; folder?: unknown } | null;
    if (!body || typeof body.contentType !== "string" || typeof body.size !== "number" || !Number.isSafeInteger(body.size)) {
      return NextResponse.json({ error: "ফাইলের তথ্য সঠিক নয়।" }, { status: 400 });
    }
    const contentType = body.contentType.toLowerCase();
    const extension = MIME_EXTENSIONS[contentType];
    const mediaType = contentType.startsWith("image/") ? "image" : contentType.startsWith("video/") ? "video" : "";
    const limit = mediaType === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (!extension || !mediaType || (body.mediaType && body.mediaType !== mediaType)) {
      return NextResponse.json({ error: "এই ফাইল ফরম্যাট সমর্থিত নয়।" }, { status: 415 });
    }
    if (body.size <= 0 || body.size > limit) {
      return NextResponse.json({ error: mediaType === "video" ? "ভিডিও সর্বোচ্চ ১০০ MB হতে পারবে।" : "ছবি সর্বোচ্চ ৮ MB হতে পারবে।" }, { status: 413 });
    }

    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucket = process.env.R2_BUCKET_NAME;
    const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/$/, "");
    if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBaseUrl) {
      return NextResponse.json({ error: "R2 সেটআপ সম্পূর্ণ হয়নি। Netlify-তে R2-এর পাঁচটি Environment Variable যোগ করতে হবে।" }, { status: 503 });
    }

    const folderInput = typeof body.folder === "string" ? body.folder : "gallery";
    const folder = ["gallery", "swatches", "color-gallery", "product-gallery", "videos"].includes(folderInput) ? folderInput : "gallery";
    const key = `products/${folder}/${randomUUID()}.${extension}`;
    const host = `${accountId}.r2.cloudflarestorage.com`;
    const canonicalUri = `/${awsEncode(bucket)}/${key.split("/").map(awsEncode).join("/")}`;
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.slice(0, 8);
    const scope = `${dateStamp}/auto/s3/aws4_request`;
    const query: Record<string, string> = {
      "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
      "X-Amz-Credential": `${accessKeyId}/${scope}`,
      "X-Amz-Date": amzDate,
      "X-Amz-Expires": "900",
      "X-Amz-SignedHeaders": "host",
    };
    const canonicalQuery = Object.entries(query).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([name, value]) => `${awsEncode(name)}=${awsEncode(value)}`).join("&");
    const canonicalRequest = ["PUT", canonicalUri, canonicalQuery, `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
    const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, createHash("sha256").update(canonicalRequest).digest("hex")].join("\n");
    const signature = createHmac("sha256", signingKey(secretAccessKey, dateStamp)).update(stringToSign).digest("hex");
    const uploadUrl = `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;

    return NextResponse.json({
      uploadUrl,
      publicUrl: `${publicBaseUrl}/${key.split("/").map(awsEncode).join("/")}`,
      method: "PUT",
      headers: { "Content-Type": contentType },
      expiresIn: 900,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    if (message === "UNAUTHENTICATED") return NextResponse.json({ error: "Admin account দিয়ে সাইন ইন করুন।" }, { status: 401 });
    if (message === "EMAIL_NOT_VERIFIED") return NextResponse.json({ error: "Admin account-এর ইমেইল যাচাই করুন।" }, { status: 403 });
    console.error("R2 upload URL creation failed:", message);
    return NextResponse.json({ error: "নিরাপদ আপলোড লিংক তৈরি করা যায়নি।" }, { status: 500 });
  }
}
