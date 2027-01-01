"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";

type Report = {
  orderCount: number; cancelledCount: number; pendingCount: number; processingCount: number;
  shippedCount: number; deliveredCount: number; completedCount: number; grossSales: number;
  productSales: number; deliveryFees: number; itemQuantity: number; averageOrderValue: number;
  topProducts: Array<{ productId: string; productName: string; quantity: number; sales: number }>;
};
const today = new Date();
const dateValue = (date: Date) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, "0"), d = String(date.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
};
const money = (value: number) => "৳" + Number(value || 0).toLocaleString("bn-BD");

export default function AdminReportsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [to, setTo] = useState(dateValue(today));
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 29); return dateValue(d); });
  const [report, setReport] = useState<Report | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [productQuery, setProductQuery] = useState("");

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  async function loadReport() {
    setBusy(true); setError("");
    try {
      const currentUser = auth?.currentUser;
      if (!currentUser) throw new Error("প্রথমে Admin account দিয়ে সাইন ইন করুন।");
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/admin/reports?from=" + encodeURIComponent(from) + "&to=" + encodeURIComponent(to), {
        headers: { Authorization: "Bearer " + token }, cache: "no-store",
      });
      const result = await response.json() as { error?: string; report?: Report; truncated?: boolean };
      if (!response.ok || !result.report) throw new Error(result.error ?? "রিপোর্ট পাওয়া যায়নি।");
      setReport(result.report); setTruncated(Boolean(result.truncated));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "রিপোর্ট তৈরি করা যায়নি।");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches the initial report after auth/role verification.
    void loadReport();
    // Initial report is loaded after role verification; filters load on button click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user]);

  if (loading || !user) return <main className="grid min-h-screen place-items-center p-6">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  if (user.role !== "super_admin" && user.role !== "manager") return <main className="p-8">প্রবেশাধিকার নেই।</main>;

  const cards = report ? [
    ["মোট অর্ডার", report.orderCount], ["বাতিল অর্ডার", report.cancelledCount],
    ["পণ্য বিক্রয়", money(report.productSales)], ["ডেলিভারি চার্জ", money(report.deliveryFees)],
    ["মোট বিক্রয়", money(report.grossSales)], ["গড় অর্ডার মূল্য", money(report.averageOrderValue)],
    ["বিক্রীত পণ্যের পরিমাণ", report.itemQuantity], ["ডেলিভারি সম্পন্ন", report.completedCount],
  ] as Array<[string, string | number]> : [];

  function downloadCsv() {
    if (!report) return;
    const rows = [
      ["প্রতিবেদন", "মান"],
      ["শুরুর তারিখ", from], ["শেষ তারিখ", to],
      ["মোট অর্ডার", report.orderCount], ["বাতিল অর্ডার", report.cancelledCount],
      ["পণ্য বিক্রয়", report.productSales], ["ডেলিভারি চার্জ", report.deliveryFees],
      ["মোট বিক্রয়", report.grossSales], ["গড় অর্ডার মূল্য", report.averageOrderValue],
      ["বিক্রীত পণ্যের পরিমাণ", report.itemQuantity], [],
      ["পণ্য", "পরিমাণ", "বিক্রয়"],
      ...report.topProducts.map((p) => [p.productName, p.quantity, p.sales]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((cell) => '"' + String(cell ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "siyabah-report-" + from + "-to-" + to + ".csv";
    anchor.click(); URL.revokeObjectURL(url);
  }

  const normalizedProductQuery = productQuery.trim().toLowerCase();
  const filteredTopProducts = report ? report.topProducts.filter((p) => !normalizedProductQuery || p.productName.toLowerCase().includes(normalizedProductQuery) || p.productId.toLowerCase().includes(normalizedProductQuery)) : [];

  return <main className="policy-page min-h-screen px-4 py-8" style={{ background: "var(--bg)", color: "var(--ink)" }}><div className="mx-auto max-w-6xl">
    <div className="mb-3 flex flex-wrap items-center gap-3"><Link href="/admin/dashboard" className="rounded-lg border px-3 py-1.5 text-sm font-semibold" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}>← ড্যাশবোর্ডে ফিরুন</Link></div>
    
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">ব্যবসার রিপোর্ট</h1><p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>নির্বাচিত সময়ের অর্ডার ও বিক্রয়ের সারাংশ</p></div>
      <button type="button" onClick={downloadCsv} disabled={!report} className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-40" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}>CSV ডাউনলোড</button></div>
    <section className="policy-card mt-5 flex flex-wrap items-end gap-3 rounded-xl border p-4" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}>
      <label className="grid gap-1 text-sm" style={{ color: "var(--ink)" }}>শুরুর তারিখ<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border p-2" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}/></label>
      <label className="grid gap-1 text-sm" style={{ color: "var(--ink)" }}>শেষ তারিখ<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border p-2" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}/></label>
      <button type="button" onClick={() => void loadReport()} disabled={busy || !from || !to || from > to} className="rounded-lg bg-[#06452f] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "তৈরি হচ্ছে..." : "রিপোর্ট দেখুন"}</button>
    </section>
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {truncated && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">এই সময়সীমায় ৫,০০০টি অর্ডার পাওয়া গেছে। সম্পূর্ণ রিপোর্টের জন্য সময়সীমা ছোট করুন।</p>}
    {report && <>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{cards.map(([label, value]) => <article key={label} className="policy-card rounded-xl border p-4 shadow-sm" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}><p className="text-xs" style={{ color: "var(--muted)" }}>{label}</p><p className="mt-2 text-xl font-bold" style={{ color: "var(--ink)" }}>{typeof value === "number" ? value.toLocaleString("bn-BD") : value}</p></article>)}</div>
      <section className="policy-card mt-6 rounded-xl border p-4 shadow-sm" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}><h2 className="font-bold">অর্ডারের অবস্থা</h2><div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <p>নতুন: <strong>{report.pendingCount.toLocaleString("bn-BD")}</strong></p><p>প্রক্রিয়াধীন: <strong>{report.processingCount.toLocaleString("bn-BD")}</strong></p><p>কুরিয়ারে: <strong>{report.shippedCount.toLocaleString("bn-BD")}</strong></p><p>ডেলিভারি সম্পন্ন: <strong>{report.deliveredCount.toLocaleString("bn-BD")}</strong></p>
      </div></section>
      <section className="policy-card mt-6 rounded-xl border p-4 shadow-sm" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">বেশি বিক্রি হওয়া পণ্য</h2><input type="search" value={productQuery} onChange={(e) => setProductQuery(e.target.value)} placeholder="পণ্যের নাম লিখে রিপোর্ট খুঁজুন..." className="w-full max-w-xs rounded-lg border px-3 py-1.5 text-sm outline-none placeholder:opacity-60" style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }} /></div>
        {filteredTopProducts.length ? <div className="mt-3 divide-y" style={{ borderColor: "var(--line)" }}>{filteredTopProducts.map((p) => <div key={p.productId} className="policy-item-card flex justify-between gap-3 border-b py-3 text-sm" style={{ borderColor: "var(--line)" }}><span>{p.productName} <span style={{ color: "var(--muted)" }}>× {p.quantity.toLocaleString("bn-BD")}</span></span><strong style={{ color: "var(--price-color)" }}>{money(p.sales)}</strong></div>)}</div> : <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>এই সময়ে বিক্রির তথ্য নেই।</p>}
      </section>
      <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>বাতিল অর্ডার মোট বিক্রয় থেকে বাদ। সর্বোচ্চ ৫,০০০টি অর্ডার গণনা করা হয়।</p>
    </>}
  </div></main>;
}
