import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { canPackerTransition } from "@/lib/server/order-workflow";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (!["super_admin", "manager", "packer"].includes(String(user.role))) {
      return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    }
    const { db } = getAdminServices();
    const snapshot = await db.collection("orders")
      .where("status", "in", ["pending", "processing", "shipped"])
      .limit(200)
      .get();
    const orders = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        orderNumber: data.orderNumber ?? doc.id,
        status: data.status,
        customer: data.customer ?? {},
        items: Array.isArray(data.items) ? data.items : [],
        subtotal: Number(data.subtotal ?? 0),
        deliveryFee: Number(data.deliveryFee ?? 0),
        total: Number(data.total ?? 0),
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null,
        note: data.note ?? "",
      };
    }).sort((a, b) => {
      const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
      const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
      return tb - ta;
    });
    return NextResponse.json({ orders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("Packer order queue failed:", error);
    return NextResponse.json({ error: "অর্ডার কিউ পাওয়া যায়নি।" }, {
      status: message === "UNAUTHENTICATED" ? 401 : message === "EMAIL_NOT_VERIFIED" ? 403 : 500,
    });
  }
}

export async function POST(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (!["super_admin", "manager", "packer"].includes(String(user.role))) {
      return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    }
    const body = await request.json().catch(() => null) as { orderId?: unknown; status?: unknown } | null;
    const orderId = typeof body?.orderId === "string" ? body.orderId : "";
    const next = body?.status;
    if (!orderId || orderId.length > 128 || (next !== "processing" && next !== "shipped")) {
      return NextResponse.json({ error: "অর্ডার ও পরবর্তী অবস্থা সঠিক নয়।" }, { status: 422 });
    }
    const { db } = getAdminServices();
    const ref = db.collection("orders").doc(orderId);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("ORDER_NOT_FOUND");
      const current = snap.data()!.status;
      if (!canPackerTransition(current, next)) {
        throw new Error("INVALID_TRANSITION");
      }
      const now = new Date();
      tx.update(ref, {
        status: next, updatedAt: now,
        ...(next === "shipped" ? { shippedAt: now, shippedBy: user.uid } : { processingAt: now, processingBy: user.uid }),
      });
      tx.create(db.collection("auditLogs").doc(), {
        action: "packer_order_status_updated", actorUid: user.uid, targetId: orderId,
        targetType: "order", status: next, createdAt: now,
      });
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHENTICATED" ? 401 : message === "EMAIL_NOT_VERIFIED" ? 403 :
      message === "ORDER_NOT_FOUND" ? 404 : message === "INVALID_TRANSITION" ? 409 : 500;
    if (status === 500) console.error("Packer order update failed:", error);
    return NextResponse.json({
      error: status === 404 ? "অর্ডার পাওয়া যায়নি।" : status === 409 ? "এই অর্ডারের অবস্থা পরিবর্তন করা যাচ্ছে না।" : "অর্ডার আপডেট হয়নি।",
    }, { status });
  }
}
