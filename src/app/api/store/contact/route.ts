import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { contactDefaults, validateContactSettings } from "@/lib/server/contact-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const snap = await db.collection("settings").doc("contact").get();
    if (!snap.exists) {
      return NextResponse.json({ contact: contactDefaults }, { headers: { "Cache-Control": "no-store" } });
    }
    const validated = validateContactSettings({ ...contactDefaults, ...snap.data() });
    return NextResponse.json(
      { contact: validated.ok ? validated.data : contactDefaults },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ contact: contactDefaults }, { headers: { "Cache-Control": "no-store" } });
  }
}
