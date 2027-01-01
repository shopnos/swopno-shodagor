import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set([
  "pending",
  "processing",
  "shipped",
  "delivered",
  "returned",
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  try {
    const actor = await verifyAdminRequest(request);
    if (actor.role !== "super_admin" && actor.role !== "manager") {
      return NextResponse.json(
        { error: "শুধু Manager বা Super Admin অর্ডার স্ট্যাটাস পরিবর্তন করতে পারবেন।" },
        { status: 403 },
      );
    }

    const { orderId } = await context.params;
    const cleanId = decodeURIComponent(orderId || "").trim();
    if (!cleanId) {
      return NextResponse.json({ error: "অর্ডার আইডি সঠিক নয়।" }, { status: 400 });
    }

    const body = (await request.json().catch(() => null)) as {
      status?: unknown;
      courierLink?: unknown;
      courierLater?: unknown;
      returnReason?: unknown;
    } | null;

    const status = typeof body?.status === "string" ? body.status.trim() : "";
    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "সঠিক অর্ডার স্ট্যাটাস নির্বাচন করুন।" },
        { status: 422 },
      );
    }

    const courierLater = Boolean(body?.courierLater);
    const rawCourierLink =
      typeof body?.courierLink === "string" ? body.courierLink.trim().slice(0, 500) : "";
    const rawReturnReason =
      typeof body?.returnReason === "string" ? body.returnReason.trim().slice(0, 500) : "";

    if (status === "shipped" && !courierLater && !rawCourierLink) {
      return NextResponse.json(
        {
          error:
            "কুরিয়ারে পাঠাতে ট্র্যাকিং লিংক দিন অথবা 'লিংক পরে দেওয়া হবে' টিক দিন।",
        },
        { status: 422 },
      );
    }

    if (status === "returned" && rawReturnReason.length < 3) {
      return NextResponse.json(
        { error: "অর্ডার রিটার্ন করতে অবশ্যই রিটার্নের কারণ লিখতে হবে।" },
        { status: 422 },
      );
    }

    const { db } = getAdminServices();
    const ref = db.collection("orders").doc(cleanId);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "অর্ডারটি পাওয়া যায়নি।" }, { status: 404 });
    }

    const now = new Date();
    const update: Record<string, unknown> = {
      status,
      updatedAt: now,
      updatedBy: actor.uid,
    };

    if (status === "shipped") {
      update.courierLink = courierLater ? "লিংক পরে দেওয়া হবে" : rawCourierLink;
      update.shippedAt = now;
    } else if (status === "delivered") {
      update.deliveredAt = now;
    } else if (status === "returned") {
      update.returnReason = rawReturnReason;
      update.returnedAt = now;
    }

    await ref.set(update, { merge: true });
    await db.collection("auditLogs").add({
      action: "order_status_updated",
      actorUid: actor.uid,
      targetId: cleanId,
      targetType: "order",
      status,
      ...(status === "shipped" ? { courierLink: update.courierLink } : {}),
      ...(status === "returned" ? { returnReason: rawReturnReason } : {}),
      createdAt: now,
    });

    return NextResponse.json({
      success: true,
      status,
      courierLink: typeof update.courierLink === "string" ? update.courierLink : undefined,
      returnReason: typeof update.returnReason === "string" ? update.returnReason : undefined,
      message: "অর্ডারের স্ট্যাটাস সফলভাবে আপডেট হয়েছে।",
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return NextResponse.json(
      {
        error:
          m === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : m === "EMAIL_NOT_VERIFIED"
              ? "ইমেইল যাচাই করুন।"
              : "অর্ডারের স্ট্যাটাস আপডেট করা যায়নি।",
      },
      { status: m === "UNAUTHENTICATED" ? 401 : m === "EMAIL_NOT_VERIFIED" ? 403 : 500 },
    );
  }
}
