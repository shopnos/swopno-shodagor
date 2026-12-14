/* Firestore document data is runtime-validated at the API boundary. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    if (!slug || slug.length > 120) return NextResponse.json({ error: "পণ্য পাওয়া যায়নি।" }, { status: 404 });
    const { db } = getAdminServices();
    const snapshot = await db.collection("products").where("slug", "==", slug).where("status", "==", "active").limit(1).get();
    if (snapshot.empty) return NextResponse.json({ error: "পণ্য পাওয়া যায়নি।" }, { status: 404 });
    const doc = snapshot.docs[0];
    const data = doc.data();
    let colors = Array.isArray(data.colors) ? data.colors : [];
    if (data.productType !== "simple" && !Array.isArray(data.colors)) {
      const legacy = await db.collection("products").doc(doc.id).collection("variants").get();
      const grouped = new Map<string, any>();
      legacy.docs.forEach((item) => {
        const row = item.data();
        const name = typeof row.optionName === "string" ? row.optionName : "অন্যান্য";
        const key = name.toLocaleLowerCase("en");
        const size = { id: item.id, sku: row.sku ?? "", size: row.size ?? "এক সাইজ", price: row.price ?? 0, salePrice: row.salePrice, stockQuantity: row.stockQuantity ?? 0, reservedQuantity: row.reservedQuantity ?? 0, isActive: row.isActive !== false };
        const group = grouped.get(key);
        if (group) group.sizes.push(size);
        else grouped.set(key, { id: key || "legacy-option", name, imageUrls: Array.isArray(row.imageUrls) ? row.imageUrls : [], sizes: [size], sortOrder: row.sortOrder ?? 0 });
      });
      colors = [...grouped.values()];
    }
    const product = {
      id: doc.id, slug: data.slug ?? slug, name: data.name ?? "", shortDescription: data.shortDescription ?? "",
      description: data.description ?? "", categoryId: data.categoryId ?? "", categoryName: data.categoryName ?? "",
      status: "active", productType: data.productType === "simple" ? "simple" : "variable", featured: data.featured === true,
      tags: Array.isArray(data.tags) ? data.tags : [], imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
      ...(typeof data.sku === "string" ? { sku: data.sku } : {}), ...(typeof data.price === "number" ? { price: data.price } : {}),
      ...(typeof data.salePrice === "number" ? { salePrice: data.salePrice } : {}),
      ...(typeof data.stockQuantity === "number" ? { stockQuantity: data.stockQuantity } : {}),
      ...(typeof data.reservedQuantity === "number" ? { reservedQuantity: data.reservedQuantity } : {}),
      ...(productTypeIsVariable(data) ? { colors } : {}),
      ...(typeof data.videoUrl === "string" ? { videoUrl: data.videoUrl } : {}),
      variantCount: data.variantCount ?? colors.reduce((n: number, c: any) => n + (c.sizes?.length ?? 0), 0),
    };
    return NextResponse.json({ product });
  } catch (error) {
    console.error("Public product lookup failed:", error);
    return NextResponse.json({ error: "পণ্যের তথ্য লোড করা যায়নি।" }, { status: 503 });
  }
}

function productTypeIsVariable(data: Record<string, any>) {
  return data.productType !== "simple";
}
