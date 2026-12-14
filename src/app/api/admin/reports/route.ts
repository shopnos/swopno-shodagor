import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { summarizeOrders } from "@/lib/server/report-summary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseDate(value: string | null, fallback: Date) {
  if (!value) return fallback;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (calendarDate.getUTCFullYear() !== year || calendarDate.getUTCMonth() + 1 !== month || calendarDate.getUTCDate() !== day) return null;
  return new Date(value + "T00:00:00+06:00");
}

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json({ error: "প্রবেশাধিকার নেই।" }, { status: 403 });
    }
    const url = new URL(request.url);
    const today = new Date();
    const defaultTo = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const defaultFrom = new Date(defaultTo);
    defaultFrom.setUTCDate(defaultFrom.getUTCDate() - 29);
    const from = parseDate(url.searchParams.get("from"), defaultFrom);
    const to = parseDate(url.searchParams.get("to"), defaultTo);
    if (!from || !to || from > to) {
      return NextResponse.json({ error: "তারিখের সীমা সঠিক নয়।" }, { status: 422 });
    }
    const exclusiveEnd = new Date(to.getTime() + 24 * 60 * 60 * 1000);
    const { db } = getAdminServices();
    const snapshot = await db.collection("orders")
      .where("createdAt", ">=", Timestamp.fromDate(from))
      .where("createdAt", "<", Timestamp.fromDate(exclusiveEnd))
      .orderBy("createdAt", "desc")
      .limit(5000)
      .get();
    const orders = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        status: String(data.status ?? "pending"),
        total: Number(data.total ?? 0),
        subtotal: Number(data.subtotal ?? 0),
        deliveryFee: Number(data.deliveryFee ?? 0),
        items: Array.isArray(data.items) ? data.items : [],
      };
    });
    return NextResponse.json({
      from: url.searchParams.get("from") ?? defaultFrom.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }),
      to: url.searchParams.get("to") ?? defaultTo.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }),
      report: summarizeOrders(orders),
      truncated: snapshot.size === 5000,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHENTICATED" ? 401 : message === "EMAIL_NOT_VERIFIED" ? 403 : 500;
    return NextResponse.json({ error: status === 401 ? "সাইন ইন করুন।" : status === 403 ? "ইমেইল যাচাই করুন।" : "রিপোর্ট তৈরি করা যায়নি।" }, { status });
  }
}
