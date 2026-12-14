import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const decoded = await verifyAdminRequest(request);
    if (decoded.role !== "super_admin" && decoded.role !== "manager") {
      return NextResponse.json({ error: "You do not have permission to view products." }, { status: 403 });
    }

    const { db } = getAdminServices();
    const snapshot = await db.collection("products")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    const products = snapshot.docs.map((item) => {
      const data = item.data();
      const colors = Array.isArray(data.colors) ? data.colors : [];
      const variantCount = typeof data.variantCount === "number"
        ? data.variantCount
        : colors.reduce((total: number, color: { sizes?: unknown[] }) => total + (Array.isArray(color.sizes) ? color.sizes.length : 0), 0);
      const stockQuantity = data.productType === "simple"
        ? (typeof data.stockQuantity === "number" ? data.stockQuantity : 0)
        : colors.reduce((total: number, color: { stockQuantity?: number; reservedQuantity?: number; sizes?: { stockQuantity?: number; reservedQuantity?: number }[] }) => {
            const sizes = color.sizes ?? [];
            const sharedColorStock = sizes.some((size) => size.stockQuantity === undefined)
              ? Math.max(0, (color.stockQuantity ?? 0) - (color.reservedQuantity ?? 0))
              : 0;
            const separateSizeStock = sizes.reduce((sum, size) => sum + (size.stockQuantity === undefined
              ? 0
              : Math.max(0, size.stockQuantity - (size.reservedQuantity ?? 0))), 0);
            return total + sharedColorStock + separateSizeStock;
          }, 0);
      return {
        id: item.id,
        name: typeof data.name === "string" ? data.name : "নামবিহীন পণ্য",
        slug: typeof data.slug === "string" ? data.slug : "",
        status: typeof data.status === "string" ? data.status : "draft",
        productType: data.productType === "simple" ? "simple" : "variable",
        sku: typeof data.sku === "string" ? data.sku : "",
        price: typeof data.price === "number" ? data.price : null,
        salePrice: typeof data.salePrice === "number" ? data.salePrice : null,
        stockQuantity,
        variantCount,
        imageUrl: Array.isArray(data.imageUrls) && typeof data.imageUrls[0] === "string" ? data.imageUrls[0] : "",
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? null,
      };
    });

    return NextResponse.json({ products, count: products.length, limit: 100 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    if (message === "UNAUTHENTICATED") return NextResponse.json({ error: "Sign in is required." }, { status: 401 });
    if (message === "EMAIL_NOT_VERIFIED") return NextResponse.json({ error: "Verify the account email first." }, { status: 403 });
    console.error("Admin product listing failed:", message);
    return NextResponse.json({ error: "পণ্যের তালিকা লোড করা যায়নি।" }, { status: 500 });
  }
}
