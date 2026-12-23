import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { getCatalogPricing, getCatalogStock } from "@/lib/storefront/catalog-summary";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawLimit = Number(url.searchParams.get("limit") ?? 100);
    const limit = Number.isInteger(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 100;
    const cursor = url.searchParams.get("cursor")?.trim() ?? "";
    const { db } = getAdminServices();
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
    const docs = hasMore ? snapshot.docs.slice(0, limit) : snapshot.docs;
    const products = docs.map((doc) => {
      const data = doc.data();
      const images = Array.isArray(data.imageUrls) ? data.imageUrls : [];
      const pricing = getCatalogPricing(data);
      const stock = getCatalogStock(data);
      return {
        id: doc.id, slug: String(data.slug ?? ""), name: String(data.name ?? ""),
        shortDescription: String(data.shortDescription ?? ""), categoryName: String(data.categoryName ?? ""),
        productType: data.productType === "simple" ? "simple" : "variable",
        imageUrl: typeof images[0] === "string" ? images[0] : null,
        price: pricing.regularPrice,
        ...(pricing.salePrice !== undefined ? { salePrice: pricing.salePrice } : {}),
        ...(pricing.discountPercent > 0 ? { discountPercent: pricing.discountPercent } : {}),
        stock,
        videoUrl: typeof data.videoUrl === "string" ? data.videoUrl : undefined,
      };
    });
    const nextCursor = hasMore ? docs[docs.length - 1]?.id ?? null : null;
    return NextResponse.json({ products, hasMore, nextCursor });
  } catch (error) {
    console.error("Public product listing failed:", error);
    return NextResponse.json({ error: "পণ্যের তালিকা লোড করা যায়নি।" }, { status: 503 });
  }
}
