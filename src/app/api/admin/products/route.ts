import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { validateProductCreateInput } from "@/lib/server/product-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const decoded = await verifyAdminRequest(request);
    if (decoded.role !== "super_admin" && decoded.role !== "manager") {
      return NextResponse.json({ error: "You do not have permission to create products." }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    const validation = validateProductCreateInput(body);
    if (!validation.valid) {
      return NextResponse.json({ error: "Product validation failed.", details: validation.errors }, { status: 422 });
    }

    const { db } = getAdminServices();
    const productRef = db.collection("products").doc();
    const product = validation.value;
    const slugBase = product.name.toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70);
    const slug = `${slugBase || "product"}-${productRef.id.slice(0, 8)}`;
    const now = new Date();

    const document = {
      id: productRef.id,
      slug,
      name: product.name,
      shortDescription: product.shortDescription,
      description: product.description,
      categoryId: "",
      categoryName: product.categoryName,
      status: "draft",
      productType: product.productType,
      featured: false,
      tags: product.tags,
      imageUrls: product.imageUrls,
      ...(product.productType === "simple" ? {
        sku: product.sku,
        price: product.price,
        ...(product.costPrice !== undefined ? { costPrice: product.costPrice } : {}),
        ...(product.salePrice !== undefined ? { salePrice: product.salePrice } : {}),
        stockQuantity: product.stockQuantity,
        reservedQuantity: 0,
      } : {
        colors: product.colors.map((color, colorIndex) => ({
          id: color.id,
          name: color.name.trim(),
          ...(color.swatchImageUrl ? { swatchImageUrl: color.swatchImageUrl } : {}),
          imageUrls: [...color.imageUrls],
          price: color.price,
          ...(color.costPrice !== undefined ? { costPrice: color.costPrice } : {}),
          ...(color.salePrice !== undefined ? { salePrice: color.salePrice } : {}),
          stockQuantity: color.stockQuantity,
          reservedQuantity: 0,
          sortOrder: Number.isSafeInteger(color.sortOrder) && color.sortOrder >= 0 ? color.sortOrder : colorIndex,
          sizes: color.sizes.map((size, sizeIndex) => ({
            id: size.id,
            size: size.size.trim(),
            sku: `SS-${productRef.id.slice(0, 8).toUpperCase()}-C${String(colorIndex + 1).padStart(2, "0")}-S${String(sizeIndex + 1).padStart(2, "0")}`,
            ...(size.price !== undefined ? { price: size.price } : {}),
            ...(size.costPrice !== undefined ? { costPrice: size.costPrice } : {}),
            ...(size.salePrice !== undefined ? { salePrice: size.salePrice } : {}),
            ...(size.stockQuantity !== undefined ? { stockQuantity: size.stockQuantity, reservedQuantity: size.reservedQuantity ?? 0 } : {}),
            isActive: size.isActive !== false,
          })),
        })),
      }),
      ...(product.videoUrl ? { videoUrl: product.videoUrl } : {}),
      variantCount: product.productType === "variable"
        ? product.colors.reduce((count, color) => count + color.sizes.length, 0)
        : 0,
      createdAt: now,
      updatedAt: now,
      createdBy: decoded.uid,
      updatedBy: decoded.uid,
    };

    const skus = product.productType === "simple"
      ? [product.sku as string]
      : product.colors.flatMap((color, colorIndex) => color.sizes.map((_, sizeIndex) =>
          `SS-${productRef.id.slice(0, 8).toUpperCase()}-C${String(colorIndex + 1).padStart(2, "0")}-S${String(sizeIndex + 1).padStart(2, "0")}`,
        ));
    const uniqueSkus = [...new Set(skus)];
    if (uniqueSkus.length !== skus.length) {
      return NextResponse.json({ error: "Duplicate SKU found in this product." }, { status: 422 });
    }

    await db.runTransaction(async (transaction) => {
      const skuRefs = uniqueSkus.map((sku) => ({
        sku,
        ref: db.collection("skuIndex").doc(createHash("sha256").update(sku).digest("hex")),
      }));
      const existing = await Promise.all(skuRefs.map(({ ref }) => transaction.get(ref)));
      if (existing.some((snapshot) => snapshot.exists)) throw new Error("DUPLICATE_SKU");
      transaction.create(productRef, document);
      for (const { sku, ref } of skuRefs) {
        transaction.create(ref, { sku, productId: productRef.id, createdAt: now });
      }
      transaction.create(db.collection("auditLogs").doc(), {
        action: "catalog_product_created",
        actorUid: decoded.uid,
        targetId: productRef.id,
        targetType: "product",
        createdAt: now,
      });
    });

    return NextResponse.json({
      success: true,
      product: { id: productRef.id, slug, status: "draft", productType: product.productType },
      message: "পণ্য Draft হিসেবে সংরক্ষিত হয়েছে।",
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    if (message === "UNAUTHENTICATED") return NextResponse.json({ error: "Sign in is required." }, { status: 401 });
    if (message === "EMAIL_NOT_VERIFIED") return NextResponse.json({ error: "Verify the account email first." }, { status: 403 });
    if (message === "DUPLICATE_SKU") return NextResponse.json({ error: "One or more SKU values already exist." }, { status: 409 });
    console.error("Admin product creation failed:", message);
    return NextResponse.json({ error: "Product could not be saved. Check server configuration and logs." }, { status: 500 });
  }
}
