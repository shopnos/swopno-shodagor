/* Firestore document data is runtime-validated at the API boundary. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  requestId?: string; productId?: string; colorId?: string; sizeId?: string; quantity?: number;
  customerName?: string; phone?: string; address?: string;
  deliveryZone?: "dhaka" | "nearby" | "outside"; note?: string;
};

const deliveryFees = { dhaka: 70, nearby: 100, outside: 120 } as const;

export async function POST(request: Request) {
  let body: Body;
  try { body = await request.json() as Body; }
  catch { return NextResponse.json({ error: "সঠিক অর্ডার তথ্য দিন।" }, { status: 400 }); }
  const { requestId, productId, colorId, sizeId, quantity, customerName, phone, address, deliveryZone } = body;
  if (!requestId || !/^[a-f0-9-]{36}$/i.test(requestId) || !productId || productId.length > 128 || !Number.isSafeInteger(quantity) || !quantity || quantity < 1 || quantity > 20 ||
      !customerName?.trim() || customerName.trim().length > 100 ||
      !phone?.trim() || !/^[+0-9()\s-]{8,20}$/.test(phone.trim()) ||
      !address?.trim() || address.trim().length > 500 ||
      !deliveryZone || !(deliveryZone in deliveryFees)) {
    return NextResponse.json({ error: "নাম, সঠিক ফোন, ঠিকানা, ডেলিভারি এলাকা ও পণ্যের পরিমাণ দিন।" }, { status: 422 });
  }

  try {
    const { db } = getAdminServices();
    const productRef = db.collection("products").doc(productId);
    const orderRef = db.collection("orders").doc();
    const requestRef = db.collection("orderRequests").doc(requestId);
    const now = new Date();
    const result = await db.runTransaction(async (tx) => {
      const priorRequest = await tx.get(requestRef);
      if (priorRequest.exists) return priorRequest.data()!.result;
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists) throw new Error("PRODUCT_UNAVAILABLE");
      const product = productSnap.data()!;
      if (product.status !== "active") throw new Error("PRODUCT_UNAVAILABLE");
      const qty = quantity as number;
      let unitPrice = 0, sku = "", variantName = "একক পণ্য", imageUrl: string | null = product.imageUrls?.[0] ?? null;
      let inventory: Record<string, string> = { type: "simple" };
      let productUpdate: Record<string, unknown> = {};

      if (product.productType === "simple") {
        const stock = Number(product.stockQuantity ?? 0);
        const reserved = Number(product.reservedQuantity ?? 0);
        if (!Number.isSafeInteger(stock) || stock - reserved < qty) throw new Error("OUT_OF_STOCK");
        unitPrice = Number(product.salePrice ?? product.price);
        sku = String(product.sku ?? "");
        productUpdate = { stockQuantity: stock - qty, updatedAt: now };
      } else {
        const colors = Array.isArray(product.colors) ? product.colors : [];
        const colorIndex = colors.findIndex((c: any) => c.id === colorId);
        if (colorIndex < 0) throw new Error("VARIANT_UNAVAILABLE");
        const color = colors[colorIndex];
        const sizeIndex = Array.isArray(color.sizes) ? color.sizes.findIndex((s: any) => s.id === sizeId) : -1;
        if (sizeIndex < 0) throw new Error("VARIANT_UNAVAILABLE");
        const size = color.sizes[sizeIndex];
        if (size.isActive === false) throw new Error("VARIANT_UNAVAILABLE");
        const independent = size.stockQuantity !== undefined;
        const poolStock = Number(independent ? size.stockQuantity : color.stockQuantity ?? 0);
        const poolReserved = Number(independent ? size.reservedQuantity ?? 0 : color.reservedQuantity ?? 0);
        if (!Number.isSafeInteger(poolStock) || poolStock - poolReserved < qty) throw new Error("OUT_OF_STOCK");
        unitPrice = Number(size.salePrice ?? color.salePrice ?? size.price ?? color.price);
        sku = String(size.sku ?? "");
        variantName = [color.name, size.size].filter(Boolean).join(" / ");
        imageUrl = color.imageUrls?.[0] ?? imageUrl;
        inventory = { type: independent ? "size" : "color", colorId: String(color.id), sizeId: String(size.id) };
        const nextColors = colors.map((c: any, ci: number) => {
          if (ci !== colorIndex) return c;
          if (independent) {
            return { ...c, sizes: c.sizes.map((s: any, si: number) => si === sizeIndex ? { ...s, stockQuantity: poolStock - qty } : s) };
          }
          return { ...c, stockQuantity: poolStock - qty };
        });
        productUpdate = { colors: nextColors, updatedAt: now };
      }
      if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) throw new Error("INVALID_PRICE");
      const subtotal = unitPrice * qty;
      const deliveryFee = deliveryFees[deliveryZone];
      const orderNumber = "SS-" + now.getTime().toString(36).toUpperCase() + "-" + randomUUID().slice(0, 5).toUpperCase();
      tx.update(productRef, productUpdate);
      tx.create(orderRef, {
        orderNumber, status: "pending", paymentMethod: "cod",
        customer: { name: customerName.trim(), phone: phone.trim(), address: address.trim() },
        deliveryZone, deliveryFee, note: typeof body.note === "string" ? body.note.trim().slice(0, 500) : "",
        items: [{ productId, productName: String(product.name ?? ""), variantName, sku, imageUrl, unitPrice, quantity: qty, lineTotal: subtotal, inventory }],
        subtotal, total: subtotal + deliveryFee, currency: "BDT", createdAt: now, updatedAt: now,
      });
      const orderResult = { orderNumber, subtotal, deliveryFee, total: subtotal + deliveryFee };
      tx.create(requestRef, { orderId: orderRef.id, result: orderResult, createdAt: now });
      return orderResult;
    });
    return NextResponse.json({ success: true, order: result }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "OUT_OF_STOCK" ? 409 : message === "PRODUCT_UNAVAILABLE" || message === "VARIANT_UNAVAILABLE" ? 404 : 500;
    const publicMessage = message === "OUT_OF_STOCK" ? "দুঃখিত, নির্বাচিত পরিমাণ স্টকে নেই।" :
      message === "PRODUCT_UNAVAILABLE" || message === "VARIANT_UNAVAILABLE" ? "পণ্য বা নির্বাচিত ভ্যারিয়েশনটি পাওয়া যাচ্ছে না।" :
      "অর্ডার গ্রহণ করা যায়নি। আবার চেষ্টা করুন।";
    if (status === 500) console.error("COD order creation failed:", error);
    return NextResponse.json({ error: publicMessage }, { status });
  }
}
