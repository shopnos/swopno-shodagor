/* Firestore order records are returned as a bounded, role-protected admin view. */
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ProductColor = {
  id?: string;
  name?: string;
  imageUrl?: string;
  images?: string[];
};

type ProductData = {
  imageUrl?: string;
  images?: string[];
  thumbnailUrl?: string;
  colors?: ProductColor[];
};

function resolveItemImageUrl(item: Record<string, unknown>, product?: ProductData): string {
  const existing = typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
  if (existing) return existing;
  if (!product) return "";

  const colorId = typeof item.colorId === "string" ? item.colorId.trim().toLowerCase() : "";
  const variantName = typeof item.variantName === "string" ? item.variantName.trim().toLowerCase() : "";

  if (Array.isArray(product.colors) && product.colors.length > 0) {
    const matchedColor = product.colors.find((c) => {
      const cId = typeof c.id === "string" ? c.id.trim().toLowerCase() : "";
      const cName = typeof c.name === "string" ? c.name.trim().toLowerCase() : "";
      if (colorId && cId && cId === colorId) return true;
      if (variantName && cName && (variantName.includes(cName) || cName.includes(variantName))) return true;
      return false;
    });
    const colorImg = matchedColor?.imageUrl || matchedColor?.images?.[0] || "";
    if (colorImg) return colorImg;
  }

  return product.imageUrl || product.images?.[0] || product.thumbnailUrl || "";
}

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    const { db } = getAdminServices();
    const snapshot = await db.collection("orders").orderBy("createdAt", "desc").limit(100).get();
    const rawOrders = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id, orderNumber: data.orderNumber ?? doc.id, status: data.status ?? "pending",
        paymentMethod: data.paymentMethod ?? "cod", customer: data.customer ?? {},
        items: Array.isArray(data.items) ? data.items : [], subtotal: data.subtotal ?? 0,
        deliveryFee: data.deliveryFee ?? 0, total: data.total ?? 0, createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null,
        courierLink: typeof data.courierLink === "string" ? data.courierLink : "",
        returnReason: typeof data.returnReason === "string" ? data.returnReason : "",
      };
    });

    const productIds = Array.from(
      new Set(
        rawOrders.flatMap((order) =>
          order.items
            .map((item) => (item && typeof item === "object" && typeof (item as Record<string, unknown>).productId === "string" ? ((item as Record<string, unknown>).productId as string).trim() : ""))
            .filter(Boolean)
        )
      )
    );

    const productMap = new Map<string, ProductData>();
    if (productIds.length > 0) {
      try {
        const refs = productIds.map((id) => db.collection("products").doc(id));
        const docs = await db.getAll(...refs);
        for (const pDoc of docs) {
          if (pDoc.exists) {
            productMap.set(pDoc.id, pDoc.data() as ProductData);
          }
        }
      } catch {
        // Ignore product lookup errors so orders still return
      }
    }

    const orders = rawOrders.map((order) => ({
      ...order,
      items: order.items.map((item) => {
        if (!item || typeof item !== "object") return item;
        const record = item as Record<string, unknown>;
        const productId = typeof record.productId === "string" ? record.productId.trim() : "";
        const imageUrl = resolveItemImageUrl(record, productId ? productMap.get(productId) : undefined);
        return { ...record, imageUrl };
      }),
    }));

    return NextResponse.json({ orders, count: orders.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "UNAUTHENTICATED" ? "সাইন ইন করুন।" : "অর্ডার লোড করা যায়নি।" }, { status: message === "UNAUTHENTICATED" ? 401 : 500 });
  }
}
