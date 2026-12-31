import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { getCatalogPricing, getCatalogStock } from "@/lib/storefront/catalog-summary";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value instanceof Date) return value.getTime();
  if (typeof value === "object" && "toMillis" in value && typeof (value as { toMillis?: unknown }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === "object" && "_seconds" in value && typeof (value as { _seconds?: unknown })._seconds === "number") {
    return (value as { _seconds: number })._seconds * 1000;
  }
  return 0;
}

function isMissingIndexError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; message?: unknown };
  const message = typeof err.message === "string" ? err.message.toLowerCase() : "";
  return err.code === 9 || err.code === "failed-precondition" || message.includes("requires an index") || message.includes("failed_precondition");
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawLimit = Number(url.searchParams.get("limit") ?? 100);
    const limit = Number.isInteger(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 100;
    const cursor = url.searchParams.get("cursor")?.trim() ?? "";
    const { db } = getAdminServices();

    const loadProducts = async () => {
      try {
        let query = db.collection("products")
          .where("status", "==", "active")
          .orderBy("createdAt", "desc");
        if (cursor && cursor.length <= 128) {
          const cursorSnap = await db.collection("products").doc(cursor).get();
          if (cursorSnap.exists) {
            query = query.startAfter(cursorSnap);
          }
        }
        const snapshot = await query.limit(limit + 1).get();
        const hasMore = snapshot.docs.length > limit;
        return {
          docs: hasMore ? snapshot.docs.slice(0, limit) : snapshot.docs,
          hasMore,
        };
      } catch (queryError) {
        if (!isMissingIndexError(queryError)) throw queryError;
        const fallbackSnap = await db.collection("products")
          .where("status", "==", "active")
          .get();
        const sorted = [...fallbackSnap.docs].sort(
          (a, b) => toTimestampMs(b.data().createdAt) - toTimestampMs(a.data().createdAt)
        );
        const startIndex = cursor ? sorted.findIndex((doc) => doc.id === cursor) + 1 : 0;
        const safeStart = startIndex > 0 ? startIndex : 0;
        const sliced = sorted.slice(safeStart, safeStart + limit + 1);
        const hasMore = sliced.length > limit;
        return {
          docs: hasMore ? sliced.slice(0, limit) : sliced,
          hasMore,
        };
      }
    };

    const { docs, hasMore } = await loadProducts();
    const products = docs.map((doc) => {
      const data = doc.data();
      const images = Array.isArray(data.imageUrls) ? data.imageUrls : [];
      const pricing = getCatalogPricing(data);
      const stock = getCatalogStock(data);
      const createdAtMs = toTimestampMs(data.createdAt);
      return {
        id: doc.id,
        slug: String(data.slug ?? ""),
        name: String(data.name ?? ""),
        shortDescription: String(data.shortDescription ?? ""),
        categoryName: String(data.categoryName ?? ""),
        productType: data.productType === "simple" ? "simple" : "variable",
        imageUrl: typeof images[0] === "string" ? images[0] : null,
        price: pricing.regularPrice,
        ...(pricing.salePrice !== undefined ? { salePrice: pricing.salePrice } : {}),
        ...(pricing.discountPercent > 0 ? { discountPercent: pricing.discountPercent } : {}),
        stock,
        videoUrl: typeof data.videoUrl === "string" ? data.videoUrl : undefined,
        ...(createdAtMs > 0 ? { createdAt: createdAtMs } : {}),
      };
    });
    const nextCursor = hasMore ? docs[docs.length - 1]?.id ?? null : null;
    return NextResponse.json({ products, hasMore, nextCursor });
  } catch (error) {
    console.error("Public product listing failed:", error);
    return NextResponse.json({ error: "পণ্যের তালিকা লোড করা যায়নি।" }, { status: 503 });
  }
}
