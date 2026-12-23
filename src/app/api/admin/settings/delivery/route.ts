import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { deliveryDefaults, validateDeliverySettings } from "@/lib/server/delivery-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown, fallback: string) {
  const msg = error instanceof Error ? error.message : "";
  const status = msg === "UNAUTHENTICATED" ? 401 : msg === "EMAIL_NOT_VERIFIED" || msg === "FORBIDDEN" ? 403 : 500;
  if (status === 500) console.error("Delivery settings error:", error);
  return NextResponse.json(
    { error: status === 403 ? "অনুমতি নেই।" : status === 401 ? "লগইন করুন।" : fallback },
    { status }
  );
}

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") throw new Error("FORBIDDEN");
    const { db } = getAdminServices();
    const snap = await db.collection("settings").doc("delivery").get();
    const data = snap.exists ? { ...deliveryDefaults, ...snap.data() } : deliveryDefaults;
    return NextResponse.json({ settings: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error, "ডেলিভারি সেটিংস লোড করা যায়নি।");
  }
}

export async function PUT(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") throw new Error("FORBIDDEN");
    const body = await request.json();
    const result = validateDeliverySettings(body);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 422 });

    const { db } = getAdminServices();
    const now = new Date();
    const batch = db.batch();
    batch.set(
      db.collection("settings").doc("delivery"),
      {
        ...result.data,
        status: "published",
        updatedAt: now,
        updatedBy: user.uid,
      },
      { merge: true }
    );
    batch.set(db.collection("auditLogs").doc(), {
      action: "delivery_settings_updated",
      targetType: "settings",
      targetId: "delivery",
      actorUid: user.uid,
      createdAt: now,
    });
    await batch.commit();
    return NextResponse.json({ success: true, settings: result.data });
  } catch (error) {
    return errorResponse(error, "ডেলিভারি সেটিংস সংরক্ষণ করা যায়নি।");
  }
}
