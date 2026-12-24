import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { evaluateCoupon, readCoupons } from "@/lib/server/coupon-settings";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit({
    key: `coupon-validate:${ip}`,
    limit: 20,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        valid: false,
        couponCode: "",
        discountAmount: 0,
        message: "অনেক বেশি চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
      },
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
    const body = (await request.json().catch(() => null)) as
      | { code?: unknown; subtotal?: unknown }
      | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        {
          valid: false,
          couponCode: "",
          discountAmount: 0,
          message: "সঠিক তথ্য পাঠান।",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { db } = getAdminServices();
    const coupons = await readCoupons(db);
    const result = evaluateCoupon(coupons, body.code, body.subtotal);

    return NextResponse.json(
      {
        valid: result.valid,
        couponCode: result.couponCode,
        discountAmount: result.discountAmount,
        message: result.message,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Store coupon validate error:", error);
    return NextResponse.json(
      {
        valid: false,
        couponCode: "",
        discountAmount: 0,
        message: "কুপন যাচাই করা যায়নি। আবার চেষ্টা করুন।",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
