import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { validateStorefrontSettings } from "@/lib/server/storefront-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json({ error: "এই সেটিংস পরিবর্তনের অনুমতি নেই।" }, { status: 403 });
    }
    const body = await request.json().catch(() => null) as { version?: unknown } | null;
    if (!Number.isSafeInteger(body?.version) || Number(body?.version) < 1) {
      return NextResponse.json({ error: "সঠিক সংস্করণ নির্বাচন করুন।" }, { status: 422 });
    }

    const { db } = getAdminServices();
    const version = Number(body!.version);
    const versionRef = db.collection("settingsVersions").doc("storefront").collection("versions").doc(String(version));
    const snapshot = await versionRef.get();
    if (!snapshot.exists) return NextResponse.json({ error: "এই সংস্করণটি পাওয়া যায়নি।" }, { status: 404 });
    const validation = validateStorefrontSettings(snapshot.data());
    if (!validation.valid) return NextResponse.json({ error: "সংরক্ষিত সংস্করণটি আর ব্যবহারযোগ্য নয়।" }, { status: 409 });

    const now = new Date();
    const batch = db.batch();
    batch.set(db.collection("settingsDraft").doc("storefront"), {
      ...validation.value, status: "draft", restoredFromVersion: version,
      updatedAt: now, updatedBy: user.uid,
    });
    batch.create(db.collection("auditLogs").doc(), {
      action: "storefront_settings_version_restored_to_draft",
      actorUid: user.uid, targetId: "storefront", targetType: "settings",
      version, createdAt: now,
    });
    await batch.commit();
    return NextResponse.json({ success: true, settings: validation.value, restoredFromVersion: version });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHENTICATED" ? 401 : message === "EMAIL_NOT_VERIFIED" ? 403 : 500;
    return NextResponse.json({ error: status === 403 ? "অনুমতি নেই অথবা ইমেইল যাচাই করা হয়নি।" : "পুরোনো সংস্করণ Draft-এ আনা যায়নি।" }, { status });
  }
}
