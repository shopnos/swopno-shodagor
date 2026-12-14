/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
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
      const variablePrices = colors.flatMap((color: any) =>
        (Array.isArray(color.sizes) ? color.sizes : [])
          .filter((size: any) => size.isActive !== false)
          .map((size: any) => size.salePrice ?? color.salePrice ?? size.price ?? color.price)
          .filter((value: unknown): value is number => typeof value === "number" && Number.isFinite(value))
      );
      const price = data.productType === "simple"
        ? (typeof data.price === "number" ? data.price : 0)
        : (variablePrices.length ? Math.min(...variablePrices) : 0);
      const salePrice = data.productType === "simple" && typeof data.salePrice === "number"
        ? data.salePrice : undefined;
      let stock = 0;
      if (data.productType === "simple") {
        stock = Math.max(0, Number(data.stockQuantity ?? 0) - Number(data.reservedQuantity ?? 0));
      } else {
        for (const color of colors) {
          if (!Array.isArray(color.sizes)) continue;
          const activeSizes = color.sizes.filter((size: any) => size.isActive !== false);
          if (activeSizes.some((size: any) => size.stockQuantity === undefined)) {
            stock += Math.max(0, Number(color.stockQuantity ?? 0) - Number(color.reservedQuantity ?? 0));
          }
          for (const size of activeSizes) {
            if (size.stockQuantity !== undefined) {
              stock += Math.max(0, Number(size.stockQuantity ?? 0) - Number(size.reservedQuantity ?? 0));
            }
          }
        }
      }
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
