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
      const variablePrices = colors.flatMap((color: any) => [
        ...(typeof color.salePrice === "number" ? [color.salePrice] : []),
        ...(typeof color.price === "number" ? [color.price] : []),
      ]);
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
          for (const size of color.sizes) {
            const separate = size.stockQuantity !== undefined;
            const available = separate
              ? Number(size.stockQuantity ?? 0) - Number(size.reservedQuantity ?? 0)
              : Number(color.stockQuantity ?? 0) - Number(color.reservedQuantity ?? 0);
            stock += Math.max(0, available);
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
