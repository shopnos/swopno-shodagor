import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { serializeCsv } from "@/lib/server/csv";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const cell = (value: unknown) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    const { db } = getAdminServices();
    const snap = await db.collection("products").orderBy("createdAt", "desc").limit(5000).get();
    const rows: unknown[][] = [["id","name","slug","status","productType","categoryName","sku","price","costPrice","salePrice","stockQuantity","imageUrls","videoUrl","tags","colors"]];
    for (const doc of snap.docs) {
      const p = doc.data();
      rows.push([doc.id,p.name,p.slug,p.status,p.productType,p.categoryName,p.sku,p.price,p.costPrice,p.salePrice,p.stockQuantity,
        Array.isArray(p.imageUrls)?p.imageUrls.join("|"):"",p.videoUrl,
        Array.isArray(p.tags)?p.tags.join("|"):"",
        p.productType === "variable" && Array.isArray(p.colors) ? JSON.stringify(p.colors) : ""]);
    }
    const csv = "\uFEFF" + rows.map(row => row.map(cell).join(",")).join("\r\n");
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="swopno-shodagor-products.csv"', "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: "CSV Export করা যায়নি।" }, { status: message === "UNAUTHENTICATED" ? 401 : 500 });
  }
}
