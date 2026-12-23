import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { deliveryDefaults, validateDeliverySettings } from "@/lib/server/delivery-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const snap = await db.collection("settings").doc("delivery").get();
    const merged = snap.exists ? { ...deliveryDefaults, ...snap.data() } : deliveryDefaults;
    const result = validateDeliverySettings(merged);
    const delivery = result.ok ? result.data : deliveryDefaults;
    return NextResponse.json({ delivery }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ delivery: deliveryDefaults }, { headers: { "Cache-Control": "no-store" } });
  }
}
