/* Firestore document data is runtime-validated at the API boundary. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { restoreInventory, type InventoryPool } from "@/lib/server/inventory";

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
      const productState = new Map(productSnaps.filter((snap) => snap.exists).map((snap) => [snap.id, snap.data()!]));
      const pendingUpdates = new Map<string, { ref: FirebaseFirestore.DocumentReference; patch: Record<string, unknown> }>();
      for (const item of items) {
        const productId = String(item.productId);
        const snap = productMap.get(productId);
        if (!snap?.exists) throw new Error("PRODUCT_MISSING");
        const currentProduct = productState.get(productId)!;
        const qty = Number(item.quantity);
        let pool: InventoryPool | null = null;
        if (item.inventory && (item.inventory.type === "simple" || ((item.inventory.type === "color" || item.inventory.type === "size") && typeof item.inventory.colorId === "string" && item.inventory.colorId.length > 0))) {
          pool = item.inventory as InventoryPool;
        } else if (currentProduct.productType === "simple") {
          pool = { type: "simple" };
        } else {
          const colorId = typeof item.colorId === "string" ? item.colorId : "";
          const sizeId = typeof item.sizeId === "string" ? item.sizeId : "";
          if (!colorId) throw new Error("INVENTORY_POOL_MISSING");
          const color = Array.isArray(currentProduct.colors) ? currentProduct.colors.find((c: any) => c.id === colorId) : undefined;
          const size = color && Array.isArray(color.sizes) ? color.sizes.find((s: any) => s.id === sizeId) : undefined;
          pool = { type: size?.stockQuantity !== undefined ? "size" : "color", colorId, sizeId };
        }
        const patch = restoreInventory(currentProduct, pool, qty);
        productState.set(productId, { ...currentProduct, ...patch });
        const existing = pendingUpdates.get(productId);
        pendingUpdates.set(productId, { ref: snap.ref, patch: { ...(existing?.patch ?? {}), ...patch } });
      }
      for (const { ref, patch } of pendingUpdates.values()) {
        tx.update(ref, { ...patch, updatedAt: new Date() });
      }
      tx.update(orderRef, { status: "cancelled", cancelledAt: new Date(), cancelledBy: user.uid, updatedAt: new Date() });
    });
    return NextResponse.json({ success: true, message: "অর্ডার বাতিল হয়েছে এবং স্টক ফেরত দেওয়া হয়েছে।" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHENTICATED" ? 401 : message === "EMAIL_NOT_VERIFIED" ? 403 : message === "ORDER_NOT_FOUND" ? 404 : message === "ORDER_NOT_CANCELLABLE" || message === "INVENTORY_POOL_MISSING" ? 409 : 500;
    if (status === 500) console.error("Order cancellation failed:", error);
    return NextResponse.json({ error: message === "INVENTORY_POOL_MISSING" ? "পুরোনো অর্ডারের স্টক তথ্য অসম্পূর্ণ হওয়ায় স্বয়ংক্রিয়ভাবে বাতিল করা যায়নি।" : status === 409 ? "এই অর্ডারটি এখন বাতিল করা যাবে না।" : status === 404 ? "অর্ডার পাওয়া যায়নি।" : "অর্ডার বাতিল করা যায়নি।" }, { status });
  }
}
