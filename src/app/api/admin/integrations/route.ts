import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const keys = ["bkashEnabled","smsEnabled","courierEnabled","fraudCheckerEnabled"] as const;
const defaults = { bkashEnabled:false, smsEnabled:false, courierEnabled:false, fraudCheckerEnabled:false };
async function authorize(request: Request) {
  const user = await verifyAdminRequest(request);
  if (user.role !== "super_admin") throw new Error("FORBIDDEN");
  return user;
}
export async function GET(request: Request) {
  try {
    await authorize(request);
    const { db } = getAdminServices();
    const snap = await db.collection("settings").doc("integrations").get();
    return NextResponse.json({ settings: { ...defaults, ...(snap.exists ? snap.data() : {}) } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: "Integration settings পড়া যায়নি।" }, { status: message === "UNAUTHENTICATED" ? 401 : message === "FORBIDDEN" ? 403 : 500 });
  }
}
export async function PUT(request: Request) {
  try {
    const user = await authorize(request);
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || keys.some(key => typeof body[key] !== "boolean")) return NextResponse.json({ error: "সেটিংসের মান সঠিক নয়।" }, { status: 422 });
    const settings = Object.fromEntries(keys.map(key => [key, body[key]]));
    const { db } = getAdminServices();
    await db.collection("settings").doc("integrations").set({ ...settings, updatedAt: new Date(), updatedBy: user.uid }, { merge: true });
    await db.collection("auditLogs").add({ action: "integration_settings_updated", actorUid: user.uid, createdAt: new Date() });
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: "সেটিংস সংরক্ষণ করা যায়নি।" }, { status: message === "UNAUTHENTICATED" ? 401 : message === "FORBIDDEN" ? 403 : 500 });
  }
}
