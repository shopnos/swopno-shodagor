import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import {
  readCourierFraudSettings,
  toMaskedCourierFraudSettings,
  validateCourierFraudSettings,
  writeCourierFraudSettings,
} from "@/lib/server/courier-fraud-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown, fallback: string) {
  const msg = error instanceof Error ? error.message : "";
  const status =
    msg === "UNAUTHENTICATED"
      ? 401
      : msg === "EMAIL_NOT_VERIFIED" || msg === "FORBIDDEN"
        ? 403
        : 500;
  if (status === 500) console.error("Courier/fraud settings error:", error);
  return NextResponse.json(
    {
      error:
        status === 403
          ? "অনুমতি নেই। এই সেটিংস শুধু Super Admin দেখতে ও পরিবর্তন করতে পারবেন।"
          : status === 401
            ? "লগইন করুন।"
            : fallback,
    },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin") {
      throw new Error("FORBIDDEN");
    }
    const { db } = getAdminServices();
    const settings = await readCourierFraudSettings(db);
    const masked = toMaskedCourierFraudSettings(settings);
    return NextResponse.json(
      { settings: masked },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error, "কুরিয়ার ও ফ্রড চেকার সেটিংস লোড করা যায়নি।");
  }
}

export async function PUT(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin") {
      throw new Error("FORBIDDEN");
    }
    const body = await request.json();
    const { db } = getAdminServices();
    const existing = await readCourierFraudSettings(db);
    const result = validateCourierFraudSettings(body, existing);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 422, headers: { "Cache-Control": "no-store" } }
      );
    }

    await writeCourierFraudSettings(db, result.data, user.uid);
    const masked = toMaskedCourierFraudSettings(result.data);
    return NextResponse.json(
      { success: true, settings: masked },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error, "কুরিয়ার ও ফ্রড চেকার সেটিংস সংরক্ষণ করা যায়নি।");
  }
}
