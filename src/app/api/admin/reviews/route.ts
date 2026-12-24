import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import {
  computeReviewSummary,
  normalizeReviewStatus,
  ProductReview,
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
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json(
        { error: "অনুমতি নেই।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    const snapshot = await db
      .collection("reviews")
      .orderBy("createdAt", "desc")
      .limit(300)
      .get();

    const reviews: ProductReview[] = snapshot.docs.map((doc) => {
      const data = doc.data() as Record<string, unknown>;
      return {
        id: doc.id,
        productSlug: String(data.productSlug || ""),
        productName: String(data.productName || data.productSlug || ""),
        customerName: String(data.customerName || "গ্রাহক"),
        rating: Math.min(5, Math.max(1, Number(data.rating) || 5)),
        comment: String(data.comment || ""),
        status: normalizeReviewStatus(data.status),
        createdAt: toIsoString(data.createdAt),
        updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
      };
    });

    const summary = computeReviewSummary(reviews);
    return NextResponse.json({ reviews, summary }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "রিভিউ তালিকা লোড করা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json(
        { error: "অনুমতি নেই।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const body = (await request.json().catch(() => null)) as
      | { id?: unknown; status?: unknown }
      | null;
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const status = body?.status;

    if (!id || (status !== "pending" && status !== "approved" && status !== "rejected")) {
      return NextResponse.json(
        { error: "সঠিক রিভিউ ID ও স্ট্যাটাস দিন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    await db.collection("reviews").doc(id).update({
      status,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, id, status }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "রিভিউ আপডেট করা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json(
        { error: "অনুমতি নেই।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const url = new URL(request.url);
    const id = (url.searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "রিভিউ ID প্রয়োজন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    await db.collection("reviews").doc(id).delete();

    return NextResponse.json({ ok: true, id }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "রিভিউ মুছে ফেলা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}
