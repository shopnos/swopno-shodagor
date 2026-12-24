import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { sendTelegramAlert } from "@/lib/server/notification-settings";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import {
  normalizeReviewStatus,
  normalizeSlug,
  ProductReview,
  validateNewReviewInput,
} from "@/lib/server/review-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function toIsoString(value: unknown): string {
  if (typeof value === "string") return value;
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date(0).toISOString();
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const productSlug = normalizeSlug(url.searchParams.get("productSlug"));

    if (!productSlug) {
      return NextResponse.json(
        { error: "productSlug প্রয়োজন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    const snapshot = await db
      .collection("reviews")
      .where("productSlug", "==", productSlug)
      .limit(100)
      .get();

    const approved: ProductReview[] = [];
    for (const doc of snapshot.docs) {
      const data = doc.data() as Record<string, unknown>;
      const status = normalizeReviewStatus(data.status);
      if (status !== "approved") continue;
      approved.push({
        id: doc.id,
        productSlug: String(data.productSlug || productSlug),
        productName: String(data.productName || productSlug),
        customerName: String(data.customerName || "গ্রাহক"),
        rating: Math.min(5, Math.max(1, Number(data.rating) || 5)),
        comment: String(data.comment || ""),
        status,
        createdAt: toIsoString(data.createdAt),
      });
    }

    approved.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const count = approved.length;
    const averageRating =
      count > 0
        ? Number((approved.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
        : 0;

    return NextResponse.json(
      { reviews: approved, count, averageRating },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("Store reviews GET error:", error);
    return NextResponse.json(
      { error: "রিভিউ লোড করা যায়নি।" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit({
    key: `review-submit:${ip}`,
    limit: 5,
    windowMs: 600_000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "অনেক বেশি রিভিউ পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = validateNewReviewInput(body);
    if (!parsed.ok || !parsed.data) {
      return NextResponse.json(
        { error: parsed.error || "সঠিক তথ্য দিন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const now = new Date().toISOString();
    const { db } = getAdminServices();
    const docRef = await db.collection("reviews").add({
      ...parsed.data,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    void sendTelegramAlert(
      db,
      "new_review",
      `নতুন রিভিউ (${parsed.data.rating}★)\nপণ্য: ${parsed.data.productName}\nগ্রাহক: ${parsed.data.customerName}\nমন্তব্য: ${parsed.data.comment}`
    );

    return NextResponse.json(
      {
        id: docRef.id,
        status: "pending",
        message: "ধন্যবাদ! আপনার রিভিউটি অ্যাডমিন অনুমোদনের পর পণ্যের পেজে দেখানো হবে।",
      },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("Store reviews POST error:", error);
    return NextResponse.json(
      { error: "রিভিউ জমা দেওয়া যায়নি। আবার চেষ্টা করুন।" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
