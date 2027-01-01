"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { getFreshAdminToken } from "@/lib/firebase/admin-token";

type OrderItem = {
  productName?: string;
  variantName?: string;
  quantity?: number;
  imageUrl?: string;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  customer: { name?: string; phone?: string; address?: string };
  items: OrderItem[];
  total: number;
  createdAt: string | null;
  note: string;
};

const labels: Record<string, string> = {
  pending: "নতুন অর্ডার",
  processing: "প্যাকিং চলছে",
  shipped: "কুরিয়ারে পাঠানো হয়েছে",
};

const badgeStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  processing: "bg-blue-50 text-blue-800 border-blue-200",
  shipped: "bg-purple-50 text-purple-800 border-purple-200",
};

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printPackingSlip(o: Order) {
  const win = window.open("", "_blank", "width=420,height=640");
  if (!win) {
    window.alert("পপ-আপ ব্লক করা আছে। অনুগ্রহ করে প্রিন্ট স্লিপের জন্য পপ-আপ অনুমতি দিন।");
    return;
  }

  const dateText = o.createdAt ? new Date(o.createdAt).toLocaleString("bn-BD") : "";
  const itemsHtml = o.items
    .map((x) => {
      const imgTag = x.imageUrl
        ? `<img src="${escapeHtml(x.imageUrl)}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:6px;border:1px solid #ddd;flex-shrink:0;" />`
        : "";
      return `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px dashed #ddd;">
          ${imgTag}
          <div style="flex:1;min-width:0;">
            <div style="font-weight:600;font-size:13px;">${escapeHtml(x.productName ?? "")}</div>
            ${x.variantName ? `<div style="font-size:11px;color:#555;">${escapeHtml(x.variantName)}</div>` : ""}
          </div>
          <div style="font-weight:700;font-size:13px;white-space:nowrap;">× ${escapeHtml(Number(x.quantity ?? 1).toLocaleString("bn-BD"))}</div>
        </div>
      `;
    })
    .join("");

  const html = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <title>Packing Slip - ${escapeHtml(o.orderNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 16px; color: #111; }
    .header { text-align: center; border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 12px; }
    .store { font-size: 18px; font-weight: 800; letter-spacing: 0.3px; }
    .meta { font-size: 12px; color: #444; margin-top: 2px; }
    .section { margin-bottom: 12px; font-size: 13px; }
    .label { font-size: 11px; color: #666; text-transform: uppercase; margin-bottom: 2px; }
    .total { display: flex; justify-content: space-between; font-size: 16px; font-weight: 800; border-top: 2px solid #111; padding-top: 8px; margin-top: 12px; }
    .note { background: #f5f5f5; padding: 8px; border-radius: 6px; font-size: 12px; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="store">Siyabah Yasmin</div>
    <div class="meta">প্যাকিং স্লিপ</div>
  </div>
  <div class="section">
    <div><strong>অর্ডার নম্বর:</strong> ${escapeHtml(o.orderNumber)}</div>
    <div style="font-size:12px;color:#444;margin-top:2px;"><strong>তারিখ:</strong> ${escapeHtml(dateText)}</div>
  </div>
  <div class="section">
    <div class="label">গ্রাহকের তথ্য</div>
    <div><strong>${escapeHtml(o.customer.name ?? "")}</strong></div>
    <div>${escapeHtml(o.customer.phone ?? "")}</div>
    <div style="margin-top:2px;">${escapeHtml(o.customer.address ?? "")}</div>
  </div>
  <div class="section">
    <div class="label">পণ্য তালিকা</div>
    ${itemsHtml}
  </div>
  ${o.note ? `<div class="note"><strong>নোট:</strong> ${escapeHtml(o.note)}</div>` : ""}
  <div class="total">
    <span>COD মোট</span>
    <span>৳${escapeHtml(o.total.toLocaleString("bn-BD"))}</span>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
}

export default function PackerPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [acting, setActing] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const token = await getFreshAdminToken();
      const r = await fetch("/api/admin/packer/orders", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "অর্ডার লোড হয়নি।");
      setOrders(Array.isArray(d.orders) ? d.orders : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "অর্ডার লোড হয়নি।");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && ["super_admin", "manager", "packer"].includes(user.role ?? "")) {
      void Promise.resolve().then(load);
    }
  }, [loading, user, load]);

  async function advance(o: Order, status: "processing" | "shipped") {
    setActing(o.id);
    setError("");
    try {
      const token = await getFreshAdminToken();
      const r = await fetch("/api/admin/packer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ orderId: o.id, status }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "অর্ডার আপডেট হয়নি।");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "অর্ডার আপডেট হয়নি।");
    } finally {
      setActing("");
    }
  }

  if (loading || !user) {
    return <main className="policy-page grid place-items-center p-8">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  }

  if (!["super_admin", "manager", "packer"].includes(user.role ?? "")) {
    return (
      <main className="policy-page grid place-items-center p-8 text-center">
        <div className="policy-card p-6">
          <p className="font-semibold">অনুমতি নেই।</p>
          <Link href="/account" className="policy-link mt-3 inline-block text-sm">← অ্যাকাউন্টে ফিরুন</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="policy-page px-4 py-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/account" className="policy-link text-sm">← অ্যাকাউন্ট</Link>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="policy-heading text-2xl font-bold">প্যাকিং ও কুরিয়ার কিউ</h1>
            <p className="policy-muted mt-1 text-sm">নতুন অর্ডার থেকে প্যাকিং, তারপর কুরিয়ারে হস্তান্তর</p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={busy}
            className="policy-item-card cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {busy ? "লোড হচ্ছে..." : "রিফ্রেশ"}
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {orders.map((o) => (
          <article key={o.id} className="policy-card mt-4 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="policy-heading font-mono font-bold">{o.orderNumber}</h2>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyles[o.status] ?? "bg-neutral-100 text-neutral-700 border-neutral-200"}`}>
                    {labels[o.status] ?? o.status}
                  </span>
                </div>
                <p className="policy-muted mt-1 text-xs">
                  {o.createdAt ? new Date(o.createdAt).toLocaleString("bn-BD") : ""}
                </p>
              </div>
              <b style={{ color: "var(--price-color)" }}>৳{o.total.toLocaleString("bn-BD")}</b>
            </div>

            <p className="mt-3 text-sm font-semibold">
              {o.customer.name} · {o.customer.phone}
            </p>
            <p className="policy-muted text-sm">{o.customer.address}</p>

            <div className="policy-item-card mt-3 divide-y divide-neutral-200/60 rounded-lg p-3 text-sm">
              {o.items.map((x, i) => (
                <div key={i} className={`flex items-center gap-3 ${i > 0 ? "pt-2.5 mt-2.5" : ""}`}>
                  {x.imageUrl && (
                    <img
                      src={x.imageUrl}
                      alt={x.productName ?? "পণ্য"}
                      className="h-16 w-16 shrink-0 rounded-lg border border-neutral-200 bg-white object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{x.productName}</p>
                    <p className="policy-muted mt-0.5 text-xs">
                      {x.variantName ? x.variantName + " · " : ""}× {Number(x.quantity ?? 1).toLocaleString("bn-BD")}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {o.note && <p className="policy-muted mt-2 text-sm">নোট: {o.note}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              {o.status === "pending" && (
                <button
                  type="button"
                  onClick={() => void advance(o, "processing")}
                  disabled={acting === o.id}
                  className="cursor-pointer rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {acting === o.id ? "আপডেট হচ্ছে..." : "প্যাকিং শুরু করুন"}
                </button>
              )}
              {o.status === "processing" && (
                <button
                  type="button"
                  onClick={() => void advance(o, "shipped")}
                  disabled={acting === o.id}
                  className="cursor-pointer rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {acting === o.id ? "আপডেট হচ্ছে..." : "কুরিয়ারে হস্তান্তর হয়েছে"}
                </button>
              )}
              <button
                type="button"
                onClick={() => printPackingSlip(o)}
                className="policy-item-card cursor-pointer rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold"
              >
                প্রিন্ট স্লিপ
              </button>
            </div>
          </article>
        ))}

        {!orders.length && !busy && !error && (
          <p className="policy-card policy-muted mt-5 p-6 text-sm">
            এখন কোনো অর্ডার প্যাকিংয়ের অপেক্ষায় নেই।
          </p>
        )}
      </div>
    </main>
  );
}
