import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/server/firebase-admin";
import { isAllowedImageKitVideoDuration } from "@/lib/server/imagekit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const decoded = await verifyAdminRequest(request);
    if (decoded.role !== "super_admin" && decoded.role !== "manager") {
      return NextResponse.json({ error: "আপনার ভিডিও যাচাই করার অনুমতি নেই।" }, { status: 403 });
    }

    const body = await request.json().catch(() => null) as { fileId?: unknown } | null;
    const fileId = typeof body?.fileId === "string" ? body.fileId : "";
    if (!/^[a-f0-9]{20,64}$/i.test(fileId)) {
      return NextResponse.json({ error: "ImageKit file ID সঠিক নয়।" }, { status: 400 });
    }

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) {
      return NextResponse.json({ error: "ImageKit private key Netlify environment-এ সেট করা হয়নি।" }, { status: 503 });
    }
    const authorization = "Basic " + Buffer.from(privateKey + ":").toString("base64");
    const detailsResponse = await fetch(
      "https://api.imagekit.io/v1/files/" + encodeURIComponent(fileId) + "/details",
      { headers: { Authorization: authorization, Accept: "application/json" }, cache: "no-store" },
    );
    if (detailsResponse.status === 404) {
      return NextResponse.json({ error: "আপলোড করা ভিডিও ImageKit-এ পাওয়া যায়নি।" }, { status: 404 });
    }
    if (!detailsResponse.ok) {
      console.error("ImageKit file detail lookup failed:", detailsResponse.status);
      return NextResponse.json({ error: "ImageKit থেকে ভিডিওর দৈর্ঘ্য যাচাই করা যায়নি।" }, { status: 502 });
    }

    const details = await detailsResponse.json() as {
      filePath?: unknown; fileType?: unknown; mime?: unknown; duration?: unknown;
    };
    if (typeof details.filePath !== "string" || !details.filePath.startsWith("/products/videos/")) {
      return NextResponse.json({ error: "এই ফাইলটি পণ্যের ভিডিও আপলোড ফোল্ডারের নয়।" }, { status: 403 });
    }
    if (details.fileType !== "non-image" || typeof details.mime !== "string" || !details.mime.startsWith("video/")) {
      return NextResponse.json({ error: "আপলোড করা ফাইলটি ভিডিও নয়।" }, { status: 415 });
    }

    if (!isAllowedImageKitVideoDuration(details.duration)) {
      const deleteResponse = await fetch(
        "https://api.imagekit.io/v1/files/" + encodeURIComponent(fileId),
        { method: "DELETE", headers: { Authorization: authorization }, cache: "no-store" },
      );
      if (!deleteResponse.ok && deleteResponse.status !== 404) {
        console.error("Rejected ImageKit video could not be deleted:", deleteResponse.status);
        return NextResponse.json({ error: "ভিডিও ৩০ সেকেন্ডের বেশি বা দৈর্ঘ্য যাচাই হয়নি; ফাইল মুছে ফেলার কাজ সম্পন্ন হয়নি।" }, { status: 502 });
      }
      return NextResponse.json({ error: "পণ্যের ভিডিও সর্বোচ্চ ৩০ সেকেন্ড হতে পারবে। অতিরিক্ত দৈর্ঘ্যের ফাইল মুছে দেওয়া হয়েছে।" }, { status: 422 });
    }

    return NextResponse.json({ valid: true, duration: details.duration });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    if (message === "UNAUTHENTICATED") return NextResponse.json({ error: "Admin account দিয়ে সাইন ইন করুন।" }, { status: 401 });
    if (message === "EMAIL_NOT_VERIFIED") return NextResponse.json({ error: "Admin account-এর ইমেইল যাচাই করুন।" }, { status: 403 });
    console.error("ImageKit video verification failed:", message);
    return NextResponse.json({ error: "ভিডিও যাচাই সম্পন্ন করা যায়নি।" }, { status: 500 });
  }
}
