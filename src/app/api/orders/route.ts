/* COD checkout validates cart items and reserves every product atomically. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { evaluateCoupon, validateCoupons, type CouponItem } from "@/lib/server/coupon-settings";
import { calculateDeliveryFee, type DeliverySettings, type DeliveryZone } from "@/lib/server/delivery-settings";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { reserveInventory } from "@/lib/server/inventory";
import { sendTelegramAlert } from "@/lib/server/notification-settings";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CheckoutLine = { productId: string; colorId?: string; sizeId?: string; quantity: number };
type Body = {
  requestId?: string;
  items?: CheckoutLine[];
  productId?: string;
  colorId?: string;
  sizeId?: string;
  quantity?: number;
  customerName?: string;
  phone?: string;
  address?: string;
  deliveryZone?: "dhaka" | "nearby" | "outside";
  note?: string;
  couponCode?: string;
};

const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  baseWeightKg: 1,
  dhakaCityBase: 70,
  dhakaSuburbBase: 100,
  outsideDhakaBase: 120,
  extraPerKgEnabled: false,
  extraPerKgRate: 0,
  freeDeliveryEnabled: false,
  freeDeliveryMinSubtotal: 0,
  codEnabled: true,
};

const DELIVERY_ZONE_MAP: Record<"dhaka" | "nearby" | "outside", DeliveryZone> = {
  dhaka: "dhaka_city",
  nearby: "dhaka_suburb",
  outside: "outside_dhaka",
};

function normalizeItems(body: Body): CheckoutLine[] {
  if (body.items !== undefined && !Array.isArray(body.items)) throw new Error("INVALID_ITEMS");
  const source = Array.isArray(body.items) ? body.items : [{
    productId: body.productId ?? "",
    colorId: body.colorId,
    sizeId: body.sizeId,
    quantity: body.quantity ?? 0,
  }];
  if (source.length < 1 || source.length > 20) throw new Error("INVALID_ITEMS");
  const combined = new Map<string, CheckoutLine>();
  for (const item of source) {
    if (!item || typeof item.productId !== "string" || !item.productId || item.productId.length > 128 ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 20 ||
        (item.colorId !== undefined && (typeof item.colorId !== "string" || item.colorId.length > 100)) ||
        (item.sizeId !== undefined && (typeof item.sizeId !== "string" || item.sizeId.length > 100))) {
      throw new Error("INVALID_ITEMS");
    }
    const key = [item.productId, item.colorId ?? "", item.sizeId ?? ""].join("::");
    const previous = combined.get(key);
    const quantity = (previous?.quantity ?? 0) + item.quantity;
    if (quantity > 20) throw new Error("INVALID_ITEMS");
    combined.set(key, { productId: item.productId, colorId: item.colorId, sizeId: item.sizeId, quantity });
  }
  return [...combined.values()];
}

function groupLegacyVariants(rows: Array<{ id: string; data: () => any }>): any[] {
  const grouped = new Map<string, any>();
  rows.forEach((variantDoc) => {
    const row = variantDoc.data();
    const name = typeof row.optionName === "string" ? row.optionName : "অন্যান্য";
    const key = name.toLocaleLowerCase("en");
    const size = {
      id: variantDoc.id, sku: row.sku ?? "", size: row.size ?? "এক সাইজ",
      price: row.price ?? 0, salePrice: row.salePrice,
      stockQuantity: row.stockQuantity ?? 0, reservedQuantity: row.reservedQuantity ?? 0,
      isActive: row.isActive !== false,
    };
    const group = grouped.get(key);
    if (group) group.sizes.push(size);
    else grouped.set(key, {
      id: key || "legacy-option", name,
      imageUrls: Array.isArray(row.imageUrls) ? row.imageUrls : [],
      sizes: [size], sortOrder: row.sortOrder ?? 0,
    });
  });
  return [...grouped.values()];
}

export async function POST(request: Request) {
  let body: Body;
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit({
    key: `orders-create:${ip}`,
    limit: 8,
    windowMs: 10 * 60_000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "অনেক বেশি চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  try { body = await request.json() as Body; }
  catch { return NextResponse.json({ error: "সঠিক অর্ডার তথ্য দিন।" }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "সঠিক অর্ডার তথ্য দিন।" }, { status: 400 });

  let items: CheckoutLine[];
  try { items = normalizeItems(body); }
  catch { return NextResponse.json({ error: "কার্টে ১ থেকে ২০টি সঠিক পণ্য নির্বাচন করুন। প্রতিটি পণ্যের পরিমাণ ১ থেকে ২০ হতে হবে।" }, { status: 422 }); }

  const { requestId, customerName, phone, address, deliveryZone } = body;
  if (!requestId || !/^[a-f0-9-]{36}$/i.test(requestId) ||
      !customerName?.trim() || customerName.trim().length > 100 ||
      !phone?.trim() || !/^[+0-9()\s-]{8,20}$/.test(phone.trim()) ||
      !address?.trim() || address.trim().length > 500 ||
      !deliveryZone || !(deliveryZone in DELIVERY_ZONE_MAP)) {
    return NextResponse.json({ error: "নাম, সঠিক ফোন, ঠিকানা ও ডেলিভারি এলাকা দিন।" }, { status: 422 });
  }

  try {
    const { db } = getAdminServices();
    const deliverySnap = await db.collection("settings").doc("delivery").get();
    const rawDelivery = deliverySnap.exists ? (deliverySnap.data() as Partial<DeliverySettings> | undefined) : undefined;
    const deliverySettings: DeliverySettings = {
      baseWeightKg: typeof rawDelivery?.baseWeightKg === "number" ? rawDelivery.baseWeightKg : DEFAULT_DELIVERY_SETTINGS.baseWeightKg,
      dhakaCityBase: typeof rawDelivery?.dhakaCityBase === "number" ? rawDelivery.dhakaCityBase : DEFAULT_DELIVERY_SETTINGS.dhakaCityBase,
      dhakaSuburbBase: typeof rawDelivery?.dhakaSuburbBase === "number" ? rawDelivery.dhakaSuburbBase : DEFAULT_DELIVERY_SETTINGS.dhakaSuburbBase,
      outsideDhakaBase: typeof rawDelivery?.outsideDhakaBase === "number" ? rawDelivery.outsideDhakaBase : DEFAULT_DELIVERY_SETTINGS.outsideDhakaBase,
      extraPerKgEnabled: typeof rawDelivery?.extraPerKgEnabled === "boolean" ? rawDelivery.extraPerKgEnabled : DEFAULT_DELIVERY_SETTINGS.extraPerKgEnabled,
      extraPerKgRate: typeof rawDelivery?.extraPerKgRate === "number" ? rawDelivery.extraPerKgRate : DEFAULT_DELIVERY_SETTINGS.extraPerKgRate,
      freeDeliveryEnabled: typeof rawDelivery?.freeDeliveryEnabled === "boolean" ? rawDelivery.freeDeliveryEnabled : DEFAULT_DELIVERY_SETTINGS.freeDeliveryEnabled,
      freeDeliveryMinSubtotal: typeof rawDelivery?.freeDeliveryMinSubtotal === "number" ? rawDelivery.freeDeliveryMinSubtotal : DEFAULT_DELIVERY_SETTINGS.freeDeliveryMinSubtotal,
      codEnabled: typeof rawDelivery?.codEnabled === "boolean" ? rawDelivery.codEnabled : DEFAULT_DELIVERY_SETTINGS.codEnabled,
    };

    const rawCouponCode = typeof body.couponCode === "string" ? body.couponCode.trim() : "";

    const requestRef = db.collection("orderRequests").doc(requestId);
    const couponsRef = db.collection("settings").doc("coupons");
    const productRefs = new Map(items.map((item) => [item.productId, db.collection("products").doc(item.productId)]));
    const orderRef = db.collection("orders").doc();
    const now = new Date();
    let isDuplicate = false;

    const result = await db.runTransaction(async (tx) => {
      const previous = await tx.get(requestRef);
      if (previous.exists) { isDuplicate = true; return previous.data()!.result; }

      let hasCouponsDoc = false;
      let txRawCoupons: unknown[] = [];
      let txCoupons: CouponItem[] = [];
      if (rawCouponCode) {
        const couponsSnap = await tx.get(couponsRef);
        if (couponsSnap.exists) {
          hasCouponsDoc = true;
          const data = couponsSnap.data();
          if (Array.isArray(data?.coupons)) {
            txRawCoupons = data.coupons;
          }
          const validated = validateCoupons(data);
          if (validated.ok) {
            txCoupons = validated.data;
          }
        }
      }

      const productSnaps = new Map<string, any>();
      for (const [id, ref] of productRefs) productSnaps.set(id, await tx.get(ref));

      const workingProducts = new Map<string, any>();
      for (const [id, snap] of productSnaps) {
        if (!snap.exists) throw new Error("PRODUCT_UNAVAILABLE");
        let product = snap.data()!;
        if (product.status !== "active") throw new Error("PRODUCT_UNAVAILABLE");
        if (product.productType !== "simple" && !Array.isArray(product.colors)) {
          const legacy = await tx.get(snap.ref.collection("variants"));
          product = { ...product, colors: groupLegacyVariants(legacy.docs) };
        }
        workingProducts.set(id, product);
      }

      const productPatches = new Map<string, Record<string, unknown>>();
      const orderItems = [];
      let subtotal = 0;
      let totalWeightKg = 0;
      for (const item of items) {
        const product = workingProducts.get(item.productId);
        const mutation = reserveInventory(product, {
          colorId: item.colorId, sizeId: item.sizeId, quantity: item.quantity,
        });
        const rawWeight = Number((product as { weightKg?: unknown }).weightKg);
        const unitWeightKg = Number.isFinite(rawWeight) && rawWeight > 0 ? rawWeight : 0;
        totalWeightKg += unitWeightKg * item.quantity;
        const lineTotal = mutation.unitPrice * item.quantity;
        subtotal += lineTotal;
        workingProducts.set(item.productId, { ...product, ...mutation.productPatch });
        productPatches.set(item.productId, mutation.productPatch);
        orderItems.push({
          productId: item.productId, productName: String(product.name ?? ""),
          variantName: mutation.variantName, sku: mutation.sku, imageUrl: mutation.imageUrl,
          unitPrice: mutation.unitPrice,
          ...(mutation.unitCost !== undefined ? { unitCost: mutation.unitCost } : {}),
          quantity: item.quantity, lineTotal, inventory: mutation.inventory,
        });
      }

      const effectiveWeightKg = totalWeightKg > 0 ? totalWeightKg : deliverySettings.baseWeightKg;
      const deliveryFee = calculateDeliveryFee(deliverySettings, DELIVERY_ZONE_MAP[deliveryZone], effectiveWeightKg, subtotal);
      let discountAmount = 0;
      let appliedCouponCode = "";
      let shouldUpdateCoupons = false;
      let nextCoupons: unknown[] = [];
      if (rawCouponCode) {
        const evaluation = evaluateCoupon(txCoupons, rawCouponCode, subtotal);
        if (evaluation.valid) {
          discountAmount = evaluation.discountAmount;
          appliedCouponCode = evaluation.couponCode;
          if (hasCouponsDoc && txRawCoupons.length > 0) {
            const targetCode = appliedCouponCode.trim().toUpperCase();
            nextCoupons = txRawCoupons.map((entry) => {
              if (entry && typeof entry === "object" && !Array.isArray(entry)) {
                const record = entry as Record<string, unknown>;
                const entryCode = typeof record.code === "string"
                  ? record.code.trim().toUpperCase().replace(/\s+/g, "")
                  : "";
                if (entryCode === targetCode) {
                  const prevUsed = Number(record.usedCount ?? 0);
                  const safePrevUsed = Number.isFinite(prevUsed) ? Math.max(0, Math.floor(prevUsed)) : 0;
                  return {
                    ...record,
                    usedCount: safePrevUsed + 1,
                  };
                }
              }
              return entry;
            });
            shouldUpdateCoupons = true;
          }
        }
      }
      const total = Math.max(0, subtotal - discountAmount) + deliveryFee;
      const orderNumber = "SY-" + now.getTime().toString(36).toUpperCase() + "-" + randomUUID().slice(0, 5).toUpperCase();
      const orderResult = {
        orderId: orderRef.id,
        orderNumber,
        subtotal,
        discountAmount,
        couponCode: appliedCouponCode,
        deliveryFee,
        total,
      };

      for (const [id, patch] of productPatches) {
        tx.update(productRefs.get(id)!, { ...patch, updatedAt: now });
      }
      if (shouldUpdateCoupons) {
        tx.update(couponsRef, { coupons: nextCoupons, updatedAt: now });
      }
      tx.create(orderRef, {
        orderNumber, status: "pending", paymentMethod: "cod",
        customer: { name: customerName.trim(), phone: phone.trim(), address: address.trim() },
        deliveryZone, deliveryFee, weightKg: effectiveWeightKg,
        note: typeof body.note === "string" ? body.note.trim().slice(0, 500) : "",
        items: orderItems, subtotal, discountAmount, couponCode: appliedCouponCode, total, currency: "BDT",
        createdAt: now, updatedAt: now,
      });
      tx.create(requestRef, { orderId: orderRef.id, result: orderResult, createdAt: now });
      return orderResult;
    });

    if (!isDuplicate) {
      void sendTelegramAlert(
        db,
        "new_order",
        `নতুন অর্ডার: ${result.orderNumber}\nনাম: ${customerName.trim()}\nফোন: ${phone.trim()}\nমোট: ৳${result.total}`
      );
    }

    return NextResponse.json({ success: true, order: result }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "OUT_OF_STOCK" ? 409 :
      message === "PRODUCT_UNAVAILABLE" || message === "VARIANT_UNAVAILABLE" ? 404 :
      message === "INVALID_PRICE" ? 422 : 500;
    const publicMessage = message === "OUT_OF_STOCK" ? "দুঃখিত, কার্টের এক বা একাধিক পণ্যের পর্যাপ্ত স্টক নেই।" :
      message === "PRODUCT_UNAVAILABLE" || message === "VARIANT_UNAVAILABLE" ? "কার্টের এক বা একাধিক পণ্য বা ভ্যারিয়েশন পাওয়া যাচ্ছে না।" :
      message === "INVALID_PRICE" ? "কার্টের একটি পণ্যের মূল্য সঠিক নয়।" :
      "অর্ডার গ্রহণ করা যায়নি। আবার চেষ্টা করুন।";
    if (status === 500) console.error("COD order creation failed:", error);
    return NextResponse.json({ error: publicMessage }, { status });
  }
}
