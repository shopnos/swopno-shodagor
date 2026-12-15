import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { storefrontDefaults, validateStorefrontSettings } from "@/lib/server/storefront-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorize(request: Request) {
  const user = await verifyAdminRequest(request);
  if (user.role !== "super_admin" && user.role !== "manager") throw new Error("FORBIDDEN");
  return user;
}

function errorResponse(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : "";
  const status = message === "UNAUTHENTICATED" ? 401 :
    message === "EMAIL_NOT_VERIFIED" || message === "FORBIDDEN" ? 403 : 500;
  return NextResponse.json({ error: status === 403 ? "এই সেটিংস পরিবর্তনের অনুমতি নেই।" : fallback }, { status });
}

export async function GET(request: Request) {
  try {
    await authorize(request);
    const { db } = getAdminServices();
    const [draft, published, versions] = await Promise.all([
      db.collection("settingsDraft").doc("storefront").get(),
      db.collection("settings").doc("storefront").get(),
      db.collection("settingsVersions").doc("storefront").collection("versions").orderBy("publishedVersion", "desc").limit(10).get(),
    ]);
    const data = draft.exists ? draft.data() : published.exists ? published.data() : storefrontDefaults;
    return NextResponse.json({
      settings: { ...storefrontDefaults, ...(data ?? {}) },
      published: published.exists ? published.data() : null,
      versions: versions.docs.map((item) => ({ version: item.data().publishedVersion, publishedAt: item.data().publishedAt ?? null })),
      hasDraft: draft.exists,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error, "স্টোরের ব্র্যান্ড সেটিংস লোড করা যায়নি।");
  }
}

export async function PUT(request: Request) {
  try {
    const user = await authorize(request);
    const body = await request.json().catch(() => null);
    const validation = validateStorefrontSettings(body);
    if (!validation.valid) {
      return NextResponse.json({ error: "সেটিংসের তথ্য যাচাই করা যায়নি।", details: validation.errors }, { status: 422 });
    }

    const { db } = getAdminServices();
    const now = new Date();
    const ref = db.collection("settingsDraft").doc("storefront");
    const batch = db.batch();
    batch.set(ref, {
      ...validation.value,
      status: "draft",
      updatedAt: now,
      updatedBy: user.uid,
    });
    batch.create(db.collection("auditLogs").doc(), {
      action: "storefront_settings_draft_saved",
      actorUid: user.uid,
      targetId: "storefront",
      targetType: "settings",
      createdAt: now,
    });
    await batch.commit();
    return NextResponse.json({ success: true, settings: validation.value, message: "ব্র্যান্ড সেটিংস Draft হিসেবে সংরক্ষিত হয়েছে।" });
  } catch (error) {
    return errorResponse(error, "ব্র্যান্ড সেটিংস সংরক্ষণ করা যায়নি।");
  }
}

export async function POST(request: Request) {
  try {
    const user = await authorize(request);
    const { db } = getAdminServices();
    const draftRef = db.collection("settingsDraft").doc("storefront");
    const publishedRef = db.collection("settings").doc("storefront");
    const versionCollection = db.collection("settingsVersions").doc("storefront").collection("versions");
    const result = await db.runTransaction(async (transaction) => {
      const [draft, published] = await Promise.all([
        transaction.get(draftRef),
        transaction.get(publishedRef),
      ]);
      if (!draft.exists) throw new Error("DRAFT_NOT_FOUND");
      const validation = validateStorefrontSettings(draft.data());
      if (!validation.valid) throw new Error("DRAFT_INVALID");
      const version = Number(published.data()?.publishedVersion ?? 0) + 1;
      const now = new Date();
      const snapshot = {
        ...validation.value,
        status: "published",
        publishedVersion: version,
        version,
        publishedAt: now,
        publishedBy: user.uid,
        updatedAt: now,
        updatedBy: user.uid,
      };
      transaction.set(publishedRef, snapshot);
      transaction.create(versionCollection.doc(String(version)), snapshot);
      transaction.set(draftRef, { ...draft.data(), lastPublishedVersion: version, lastPublishedAt: now }, { merge: true });
      transaction.create(db.collection("auditLogs").doc(), {
        action: "storefront_settings_published",
        actorUid: user.uid,
        targetId: "storefront",
        targetType: "settings",
        version,
        createdAt: now,
      });
      return { version, settings: validation.value };
    });
    return NextResponse.json({ success: true, ...result, message: "ব্র্যান্ড সেটিংস প্রকাশ করা হয়েছে।" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "DRAFT_NOT_FOUND") return NextResponse.json({ error: "প্রকাশ করার মতো কোনো Draft নেই।" }, { status: 409 });
    if (message === "DRAFT_INVALID") return NextResponse.json({ error: "Draft-এর তথ্য যাচাই করা যায়নি। আবার সংরক্ষণ করুন।" }, { status: 422 });
    return errorResponse(error, "ব্র্যান্ড সেটিংস প্রকাশ করা যায়নি।");
  }
}
