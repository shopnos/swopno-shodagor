/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { getCatalogPrice, getCatalogStock } from "@/lib/storefront/catalog-summary";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const snapshot = await db.collection("products")
      .where("status", "==", "active")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();
    const products = snapshot.docs.map((doc) => {
      const data = doc.data();
      const images = Array.isArray(data.imageUrls) ? data.imageUrls : [];
      const colors = Array.isArray(data.colors) ? data.colors : [];
      const price = getCatalogPrice(data);
      const stock = getCatalogStock(data);
      const salePrice = data.productType === "simple" && typeof data.salePrice === "number"
        ? data.salePrice : undefined;
      return {
        id: doc.id, slug: String(data.slug ?? ""), name: String(data.name ?? ""),
        shortDescription: String(data.shortDescription ?? ""), categoryName: String(data.categoryName ?? ""),
        productType: data.productType === "simple" ? "simple" : "variable",
        imageUrl: typeof images[0] === "string" ? images[0] : null,
        price, ...(salePrice !== undefined ? { salePrice } : {}), stock,
        videoUrl: typeof data.videoUrl === "string" ? data.videoUrl : undefined,
      };
    });
    return NextResponse.json({ products });
  } catch (error) {
    console.error("Public product listing failed:", error);
    return NextResponse.json({ error: "পণ্যের তালিকা লোড করা যায়নি।" }, { status: 503 });
  }
}
