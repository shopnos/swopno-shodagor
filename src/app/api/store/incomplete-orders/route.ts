import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { sendTelegramAlert } from "@/lib/server/notification-settings";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { validateIncompleteOrderInput } from "@/lib/server/incomplete-order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit({
    key: `incomplete-order:${ip}`,
    limit: 15,
    windowMs: 600_000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "অনেক বেশি রিকোয়েস্ট পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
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
    const parsed = validateIncompleteOrderInput(body);
    if (!parsed.ok || !parsed.phoneKey || !parsed.data) {
      return NextResponse.json(
        { error: parsed.error || "সঠিক তথ্য দিন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const now = new Date().toISOString();
    const { db } = getAdminServices();
    const ref = db.collection("incomplete_orders").doc(parsed.phoneKey);
    const existing = await ref.get();

    await ref.set(
      {
        ...parsed.data,
        status: "incomplete",
        createdAt: existing.exists
          ? (existing.data()?.createdAt ?? now)
          : now,
        updatedAt: now,
      },
      { merge: true }
    );
    if (!existing.exists) {
      void sendTelegramAlert(
        db,
        "incomplete_order",
        `অসম্পূর্ণ অর্ডার\nফোন: ${parsed.data.phone}\nনাম: ${parsed.data.customerName || "নাম নেই"}\nসম্ভাব্য মূল্য: ৳${parsed.data.subtotal}`
      );
    }

    return NextResponse.json({ ok: true, id: parsed.phoneKey }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("Store incomplete-orders POST error:", error);
    return NextResponse.json(
      { error: "তথ্য সংরক্ষণ করা যায়নি।" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
