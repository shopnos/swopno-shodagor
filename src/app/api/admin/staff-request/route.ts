import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedRequestedRoles = new Set(["manager", "packer"]);

async function verifyBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error("UNAUTHENTICATED");
  const { auth } = getAdminServices();
  try {
    return await auth.verifyIdToken(match[1], true);
  } catch {
    throw new Error("UNAUTHENTICATED");
  }
}

export async function GET(request: Request) {
  try {
    const decoded = await verifyBearerToken(request);
    const { db } = getAdminServices();
    const snap = await db.collection("staffRequests").doc(decoded.uid).get();
    if (!snap.exists) {
      return NextResponse.json({ request: null });
    }
    const data = snap.data() ?? {};
    return NextResponse.json({
      request: {
        uid: decoded.uid,
        email: typeof data.email === "string" ? data.email : decoded.email ?? "",
        displayName: typeof data.displayName === "string" ? data.displayName : "",
        requestedRole: typeof data.requestedRole === "string" ? data.requestedRole : "packer",
        status: typeof data.status === "string" ? data.status : "pending",
        note: typeof data.note === "string" ? data.note : "",
      },
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return NextResponse.json(
      { error: m === "UNAUTHENTICATED" ? "সাইন ইন করুন।" : "আবেদনের তথ্য পাওয়া যায়নি।" },
      { status: m === "UNAUTHENTICATED" ? 401 : 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const decoded = await verifyBearerToken(request);
    const body = (await request.json().catch(() => null)) as {
      displayName?: unknown;
      requestedRole?: unknown;
      note?: unknown;
    } | null;

    const requestedRole = typeof body?.requestedRole === "string" ? body.requestedRole : "";
    const displayName = typeof body?.displayName === "string" ? body.displayName.trim().slice(0, 80) : "";
    const note = typeof body?.note === "string" ? body.note.trim().slice(0, 240) : "";

    if (!allowedRequestedRoles.has(requestedRole)) {
      return NextResponse.json(
        { error: "অনুগ্রহ করে Manager অথবা Packer নির্বাচন করুন।" },
        { status: 422 },
      );
    }

    const { auth, db } = getAdminServices();
    const userRecord = await auth.getUser(decoded.uid);

    if (userRecord.customClaims?.role === "super_admin" || userRecord.customClaims?.role === "manager" || userRecord.customClaims?.role === "packer") {
      return NextResponse.json(
        { error: "আপনার অ্যাকাউন্টটি ইতিমধ্যেই স্টাফ হিসেবে অনুমোদিত।" },
        { status: 409 },
      );
    }

    if (displayName && !userRecord.displayName) {
      await auth.updateUser(decoded.uid, { displayName });
    }

    const now = new Date();
    const ref = db.collection("staffRequests").doc(decoded.uid);
    const existing = await ref.get();

    await ref.set(
      {
        uid: decoded.uid,
        email: (userRecord.email ?? "").toLowerCase(),
        displayName: displayName || userRecord.displayName || userRecord.email || "",
        emailVerified: Boolean(userRecord.emailVerified),
        requestedRole,
        note,
        status: "pending",
        createdAt: existing.exists ? existing.data()?.createdAt ?? now : now,
        updatedAt: now,
      },
      { merge: true },
    );

    return NextResponse.json({
      success: true,
      message: "আপনার আবেদনটি জমা হয়েছে। Super Admin অনুমোদন দিলে আপনি লগইন করে কাজ শুরু করতে পারবেন।",
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return NextResponse.json(
      { error: m === "UNAUTHENTICATED" ? "সাইন ইন করুন।" : "আবেদন জমা দেওয়া যায়নি।" },
      { status: m === "UNAUTHENTICATED" ? 401 : 500 },
    );
  }
}
