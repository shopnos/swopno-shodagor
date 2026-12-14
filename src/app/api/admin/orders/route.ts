/* Firestore order records are returned as a bounded, role-protected admin view. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") return NextResponse.json({ error: "অনুমতি নেই।" }, { status: 403 });
    const { db } = getAdminServices();
    const snapshot = await db.collection("orders").orderBy("createdAt", "desc").limit(100).get();
    const orders = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id, orderNumber: data.orderNumber ?? doc.id, status: data.status ?? "pending",
        paymentMethod: data.paymentMethod ?? "cod", customer: data.customer ?? {},
        items: Array.isArray(data.items) ? data.items : [], subtotal: data.subtotal ?? 0,
        deliveryFee: data.deliveryFee ?? 0, total: data.total ?? 0, createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null,
      };
    });
    return NextResponse.json({ orders, count: orders.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "UNAUTHENTICATED" ? "সাইন ইন করুন।" : "অর্ডার লোড করা যায়নি।" }, { status: message === "UNAUTHENTICATED" ? 401 : 500 });
  }
}
