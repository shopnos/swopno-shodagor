/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const normalizePhone = (value: string) => value.replace(/\D/g, "");

function toLocalPhoneKey(value: string): string {
  const digits = normalizePhone(value);
  if (digits.startsWith("880") && digits.length >= 13) {
    return "0" + digits.slice(3);
  }
  if (digits.length === 10 && digits.startsWith("1")) {
    return "0" + digits;
  }
  return digits;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderNumber = (url.searchParams.get("orderNumber") ?? "").trim();
  const phoneKey = toLocalPhoneKey(url.searchParams.get("phone") ?? "");

  if (phoneKey.length < 8 || phoneKey.length > 15 || orderNumber.length > 80) {
    return NextResponse.json(
      { error: "সঠিক মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)।" },
      { status: 422 }
    );
  }

  try {
    const { db } = getAdminServices();
    const iso = (value: any) => value?.toDate?.()?.toISOString?.() ?? null;
    const mapOrder = (data: Record<string, any>) => ({
      orderNumber: String(data.orderNumber ?? ""),
      status: String(data.status ?? "pending"),
      total: Number(data.total ?? 0),
      paymentMethod: String(data.paymentMethod ?? "cod"),
      paymentStatus: String(data.paymentStatus ?? "unpaid"),
      items: Array.isArray(data.items)
        ? data.items.map((item: any) => ({
            productName: String(item.productName ?? ""),
            variantName: String(item.variantName ?? ""),
            quantity: Number(item.quantity ?? 0),
          }))
        : [],
      createdAt: iso(data.createdAt),
      processingAt: iso(data.processingAt),
      shippedAt: iso(data.shippedAt),
      deliveredAt: iso(data.deliveredAt),
      cancelledAt: iso(data.cancelledAt),
      updatedAt: iso(data.updatedAt),
    });

    if (orderNumber) {
      const snapshot = await db
        .collection("orders")
        .where("orderNumber", "==", orderNumber)
        .limit(1)
        .get();
      if (snapshot.empty) {
        return NextResponse.json(
          { error: "অর্ডার পাওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।" },
          { status: 404 }
        );
      }
      const data = snapshot.docs[0].data();
      if (toLocalPhoneKey(String(data.customer?.phone ?? "")) !== phoneKey) {
        return NextResponse.json(
          { error: "অর্ডার নম্বর ও মোবাইল নম্বর মিলছে না।" },
          { status: 404 }
        );
      }
      const mapped = mapOrder(data);
      return NextResponse.json({ order: mapped, orders: [mapped] });
    }

    // Phone-only lookup: scan recent orders and match normalized BD phone key in-memory
    const recentSnap = await db.collection("orders").limit(200).get();
    const matched = recentSnap.docs
      .map((doc) => doc.data())
      .filter((data) => toLocalPhoneKey(String(data.customer?.phone ?? "")) === phoneKey)
      .map(mapOrder)
      .sort((a, b) => {
        const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
        const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
        return tb - ta;
      })
      .slice(0, 10);

    if (matched.length === 0) {
      return NextResponse.json(
        { error: "এই মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    return NextResponse.json({ order: matched[0], orders: matched });
  } catch (error) {
    console.error("Public order tracking failed:", error);
    return NextResponse.json(
      { error: "অর্ডারের তথ্য পাওয়া যায়নি। পরে আবার চেষ্টা করুন।" },
      { status: 503 }
    );
  }
}
