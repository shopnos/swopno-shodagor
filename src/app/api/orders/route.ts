/* Firestore document data is runtime-validated at the API boundary. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { reserveInventory } from "@/lib/server/inventory";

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
      let product = productSnap.data()!;
      if (product.status !== "active") throw new Error("PRODUCT_UNAVAILABLE");
      if (product.productType !== "simple" && !Array.isArray(product.colors)) {
        const legacy = await tx.get(productRef.collection("variants"));
        const grouped = new Map<string, any>();
        legacy.docs.forEach((variantDoc) => {
          const row = variantDoc.data();
          const name = typeof row.optionName === "string" ? row.optionName : "অন্যান্য";
          const key = name.toLocaleLowerCase("en");
          const size = { id: variantDoc.id, sku: row.sku ?? "", size: row.size ?? "এক সাইজ", price: row.price ?? 0, salePrice: row.salePrice, stockQuantity: row.stockQuantity ?? 0, reservedQuantity: row.reservedQuantity ?? 0, isActive: row.isActive !== false };
          const group = grouped.get(key);
          if (group) group.sizes.push(size);
          else grouped.set(key, { id: key || "legacy-option", name, imageUrls: Array.isArray(row.imageUrls) ? row.imageUrls : [], sizes: [size], sortOrder: row.sortOrder ?? 0 });
        });
        product = { ...product, colors: [...grouped.values()] };
      }
      const qty = quantity as number;
      const mutation = reserveInventory(product, { colorId, sizeId, quantity: qty });
      const { unitPrice, sku, variantName, imageUrl, inventory } = mutation;
      const productUpdate = { ...mutation.productPatch, updatedAt: now };
      const subtotal = unitPrice * qty;
      const deliveryFee = deliveryFees[deliveryZone];
      const orderNumber = "SS-" + now.getTime().toString(36).toUpperCase() + "-" + randomUUID().slice(0, 5).toUpperCase();
      tx.update(productRef, productUpdate);
      tx.create(orderRef, {
        orderNumber, status: "pending", paymentMethod: "cod",
        customer: { name: customerName.trim(), phone: phone.trim(), address: address.trim() },
        deliveryZone, deliveryFee, note: typeof body.note === "string" ? body.note.trim().slice(0, 500) : "",
        items: [{ productId, productName: String(product.name ?? ""), variantName, sku, imageUrl, unitPrice, ...(mutation.unitCost !== undefined ? { unitCost: mutation.unitCost } : {}), quantity: qty, lineTotal: subtotal, inventory }],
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
