/* Firestore document data is runtime-validated at the API boundary. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { validateProductCreateInput } from "@/lib/server/product-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    const { productId } = await context.params;
    const { db } = getAdminServices();
    const snapshot = await db.collection("products").doc(productId).get();
    if (!snapshot.exists) return NextResponse.json({ error: "পণ্য পাওয়া যায়নি।" }, { status: 404 });
    return NextResponse.json({ product: { id: snapshot.id, ...snapshot.data() } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "UNAUTHENTICATED" ? "সাইন ইন করুন।" : "পণ্যের তথ্য লোড করা যায়নি।" }, { status: message === "UNAUTHENTICATED" ? 401 : 500 });
  }
}

export async function PUT(request: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    const { productId } = await context.params;
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "সঠিক তথ্য দিন।" }, { status: 400 }); }
    const validation = validateProductCreateInput(body);
    if (!validation.valid) return NextResponse.json({ error: "পণ্যের তথ্য সঠিক নয়।", details: validation.errors }, { status: 422 });

    const { db } = getAdminServices();
    const productRef = db.collection("products").doc(productId);
    const product = validation.value;
    const now = new Date();
    const generatedSkus = product.productType === "simple"
      ? [product.sku as string]
      : product.colors.flatMap((color, ci) => color.sizes.map((_, si) =>
          `SS-${productId.slice(0, 8).toUpperCase()}-C${String(ci + 1).padStart(2, "0")}-S${String(si + 1).padStart(2, "0")}`));
    if (new Set(generatedSkus).size !== generatedSkus.length) return NextResponse.json({ error: "একই পণ্যে SKU পুনরাবৃত্তি হয়েছে।" }, { status: 422 });

    await db.runTransaction(async (tx) => {
      const currentSnap = await tx.get(productRef);
      if (!currentSnap.exists) throw new Error("PRODUCT_NOT_FOUND");
      const oldIndexesQuery = db.collection("skuIndex").where("productId", "==", productId);
      const oldIndexesSnap = await tx.get(oldIndexesQuery);
      const skuRefs = generatedSkus.map((sku) => ({ sku, ref: db.collection("skuIndex").doc(createHash("sha256").update(sku).digest("hex")) }));
      const newSnapshots = await Promise.all(skuRefs.map(({ ref }) => tx.get(ref)));
      const oldIds = new Set(oldIndexesSnap.docs.map((doc) => doc.id));
      if (newSnapshots.some((snap) => snap.exists && !oldIds.has(snap.id))) throw new Error("DUPLICATE_SKU");

      const old = currentSnap.data()!;
      const colors = product.productType === "variable" ? product.colors.map((color, ci) => ({
        id: color.id, name: color.name.trim(), ...(color.swatchImageUrl ? { swatchImageUrl: color.swatchImageUrl } : {}),
        imageUrls: [...color.imageUrls], price: color.price, ...(color.salePrice !== undefined ? { salePrice: color.salePrice } : {}),
        stockQuantity: color.stockQuantity, reservedQuantity: Number(old.colors?.find((c: any) => c.id === color.id)?.reservedQuantity ?? 0),
        sortOrder: Number.isSafeInteger(color.sortOrder) ? color.sortOrder : ci,
        sizes: color.sizes.map((size, si) => ({
          id: size.id, size: size.size.trim(),
          sku: `SS-${productId.slice(0, 8).toUpperCase()}-C${String(ci + 1).padStart(2, "0")}-S${String(si + 1).padStart(2, "0")}`,
          ...(size.price !== undefined ? { price: size.price } : {}),
          ...(size.salePrice !== undefined ? { salePrice: size.salePrice } : {}),
          ...(size.stockQuantity !== undefined ? { stockQuantity: size.stockQuantity, reservedQuantity: Number(old.colors?.find((c: any) => c.id === color.id)?.sizes?.find((s: any) => s.id === size.id)?.reservedQuantity ?? 0) } : {}),
          isActive: size.isActive !== false,
        })),
      })) : [];
      const document = {
        ...old, id: productId, name: product.name, categoryName: product.categoryName,
        shortDescription: product.shortDescription, description: product.description, tags: product.tags,
        productType: product.productType, imageUrls: product.imageUrls, colors,
        ...(product.productType === "simple" ? { sku: product.sku, price: product.price, ...(product.salePrice !== undefined ? { salePrice: product.salePrice } : {}), stockQuantity: product.stockQuantity } : {}),
        ...(product.productType === "variable" ? { sku: FieldValue.delete(), price: db.firestore.FieldValue.delete(), salePrice: db.firestore.FieldValue.delete(), stockQuantity: db.firestore.FieldValue.delete() } : {}),
        ...(product.videoUrl ? { videoUrl: product.videoUrl } : { videoUrl: db.firestore.FieldValue.delete() }),
        variantCount: colors.reduce((n, color) => n + color.sizes.length, 0), updatedAt: now, updatedBy: user.uid,
      };
      tx.set(productRef, document);
      for (const oldDoc of oldIndexesSnap.docs) tx.delete(oldDoc.ref);
      for (const { sku, ref } of skuRefs) tx.create(ref, { sku, productId, createdAt: now });
      tx.create(db.collection("auditLogs").doc(), { action: "catalog_product_updated", actorUid: user.uid, targetId: productId, targetType: "product", createdAt: now });
    });
    return NextResponse.json({ success: true, product: { id: productId }, message: "পণ্য আপডেট হয়েছে।" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHENTICATED" ? 401 : message === "EMAIL_NOT_VERIFIED" ? 403 : message === "PRODUCT_NOT_FOUND" ? 404 : message === "DUPLICATE_SKU" ? 409 : 500;
    if (status === 500) console.error("Product update failed:", error);
    return NextResponse.json({ error: status === 404 ? "পণ্য পাওয়া যায়নি।" : status === 409 ? "SKU অন্য পণ্যে ব্যবহৃত হচ্ছে।" : "পণ্য আপডেট করা যায়নি।" }, { status });
  }
}
