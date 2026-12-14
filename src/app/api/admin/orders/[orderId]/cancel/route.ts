/* Firestore document data is runtime-validated at the API boundary. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    const { orderId } = await context.params;
    if (!orderId || orderId.length > 128) return NextResponse.json({ error: "অর্ডার পাওয়া যায়নি।" }, { status: 404 });
    const { db } = getAdminServices();
    const orderRef = db.collection("orders").doc(orderId);
    await db.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error("ORDER_NOT_FOUND");
      const order = orderSnap.data()!;
      if (order.status === "cancelled") return;
      if (order.status !== "pending") throw new Error("ORDER_NOT_CANCELLABLE");
      const items = Array.isArray(order.items) ? order.items : [];
      const productRefs = [...new Set(items.map((item: any) => String(item.productId)))].map((id) => db.collection("products").doc(id));
      const productSnaps = await Promise.all(productRefs.map((ref) => tx.get(ref)));
      const productMap = new Map(productSnaps.map((snap) => [snap.id, snap]));
      for (const item of items) {
        const snap = productMap.get(String(item.productId));
        if (!snap?.exists) throw new Error("PRODUCT_MISSING");
        const product = snap.data()!;
        const qty = Number(item.quantity);
        const pool = item.inventory ?? { type: product.productType === "simple" ? "simple" : "color" };
        if (!Number.isSafeInteger(qty) || qty < 1) throw new Error("INVALID_ORDER_ITEM");
        if (pool.type === "simple") {
          tx.update(snap.ref, { stockQuantity: Number(product.stockQuantity ?? 0) + qty, updatedAt: new Date() });
        } else {
          const colors = Array.isArray(product.colors) ? [...product.colors] : [];
          const ci = colors.findIndex((c: any) => c.id === pool.colorId);
          if (ci < 0) throw new Error("INVENTORY_POOL_MISSING");
          if (pool.type === "size") {
            const sizes = [...(colors[ci].sizes ?? [])];
            const si = sizes.findIndex((s: any) => s.id === pool.sizeId);
            if (si < 0) throw new Error("INVENTORY_POOL_MISSING");
            sizes[si] = { ...sizes[si], stockQuantity: Number(sizes[si].stockQuantity ?? 0) + qty };
            colors[ci] = { ...colors[ci], sizes };
          } else {
            colors[ci] = { ...colors[ci], stockQuantity: Number(colors[ci].stockQuantity ?? 0) + qty };
          }
          tx.update(snap.ref, { colors, updatedAt: new Date() });
        }
      }
      tx.update(orderRef, { status: "cancelled", cancelledAt: new Date(), cancelledBy: user.uid, updatedAt: new Date() });
    });
    return NextResponse.json({ success: true, message: "অর্ডার বাতিল হয়েছে এবং স্টক ফেরত দেওয়া হয়েছে।" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHENTICATED" ? 401 : message === "EMAIL_NOT_VERIFIED" ? 403 : message === "ORDER_NOT_FOUND" ? 404 : message === "ORDER_NOT_CANCELLABLE" ? 409 : 500;
    if (status === 500) console.error("Order cancellation failed:", error);
    return NextResponse.json({ error: status === 409 ? "এই অর্ডারটি এখন বাতিল করা যাবে না।" : status === 404 ? "অর্ডার পাওয়া যায়নি।" : "অর্ডার বাতিল করা যায়নি।" }, { status });
  }
}
