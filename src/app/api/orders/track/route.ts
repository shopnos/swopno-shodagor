/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const normalizePhone = (value: string) => value.replace(/\D/g, "");

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderNumber = (url.searchParams.get("orderNumber") ?? "").trim();
  const phone = normalizePhone(url.searchParams.get("phone") ?? "");
  if (!orderNumber || orderNumber.length > 80 || phone.length < 8 || phone.length > 15) {
    return NextResponse.json({ error: "সঠিক অর্ডার নম্বর ও মোবাইল নম্বর দিন।" }, { status: 422 });
  }
  try {
    const { db } = getAdminServices();
    const snapshot = await db.collection("orders").where("orderNumber", "==", orderNumber).limit(1).get();
    if (snapshot.empty) return NextResponse.json({ error: "অর্ডার পাওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।" }, { status: 404 });
    const doc = snapshot.docs[0];
    const order = doc.data();
    if (normalizePhone(String(order.customer?.phone ?? "")) !== phone) {
      return NextResponse.json({ error: "অর্ডার নম্বর ও মোবাইল নম্বর মিলছে না।" }, { status: 404 });
    }
    const iso = (value: any) => value?.toDate?.()?.toISOString?.() ?? null;
    return NextResponse.json({
      order: {
        orderNumber: order.orderNumber, status: order.status ?? "pending",
        total: Number(order.total ?? 0), paymentMethod: order.paymentMethod ?? "cod",
        paymentStatus: order.paymentStatus ?? "unpaid",
        items: Array.isArray(order.items) ? order.items.map((item: any) => ({
          productName: String(item.productName ?? ""), variantName: String(item.variantName ?? ""),
          quantity: Number(item.quantity ?? 0),
        })) : [],
        createdAt: iso(order.createdAt), processingAt: iso(order.processingAt),
        shippedAt: iso(order.shippedAt), deliveredAt: iso(order.deliveredAt),
        cancelledAt: iso(order.cancelledAt), updatedAt: iso(order.updatedAt),
      },
    });
  } catch (error) {
    console.error("Public order tracking failed:", error);
    return NextResponse.json({ error: "অর্ডারের তথ্য পাওয়া যায়নি। পরে আবার চেষ্টা করুন।" }, { status: 503 });
  }
}
