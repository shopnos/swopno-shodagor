import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { paymentDefaults, readPaymentSettings } from "@/lib/server/payment-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const payments = await readPaymentSettings(db);
    return NextResponse.json(
      { payments },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { payments: paymentDefaults },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
