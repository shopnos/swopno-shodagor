"use client";

import Link from "next/link";
import { useCheckoutSettings } from "@/components/storefront/use-checkout-settings";

export type MemoItem = {
  productName: string;
  variantName?: string;
  quantity: number;
  lineTotal: number;
};

type OrderMemoProps = {
  orderNumber: string;
  total: number;
  paymentMethod?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  items?: MemoItem[];
};

const STORE_PHONE = "01313112216";
const WHATSAPP_URL = "https://wa.me/8801313112216";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function OrderMemo({
  orderNumber,
  total,
  paymentMethod = "cod",
  customerName = "",
  customerPhone = "",
  customerAddress = "",
  items = [],
}: OrderMemoProps) {
  const settings = useCheckoutSettings() as unknown as Record<string, unknown>;
  const storeName =
    (typeof settings.storeNameBn === "string" && settings.storeNameBn) ||
    (typeof settings.storeNameEn === "string" && settings.storeNameEn) ||
    "Siyabah Yasmin";
  const logoUrl =
    (typeof settings.compactLogoUrl === "string" && settings.compactLogoUrl) ||
    (typeof settings.logoUrl === "string" && settings.logoUrl) ||
    "";
  const dateText = new Date().toLocaleString("bn-BD");
  const paymentText =
    paymentMethod === "cod"
      ? "ক্যাশ অন ডেলিভারি (COD)"
      : paymentMethod.toUpperCase();

  function handlePrintMemo() {
    const win = window.open("", "_blank", "width=520,height=760");
    if (!win) return;
    const rows = items.length
      ? items
          .map(
            (item) => `
          <tr>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;">
              <strong>${escapeHtml(item.productName)}</strong>
              ${item.variantName ? `<div style="font-size:12px;color:#555;">${escapeHtml(item.variantName)}</div>` : ""}
            </td>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
            <td style="padding:8px 6px;border-bottom:1px solid #e5e7eb;text-align:right;">৳${item.lineTotal.toLocaleString("bn-BD")}</td>
          </tr>`,
          )
          .join("")
      : `<tr><td colspan="3" style="padding:8px 6px;color:#555;">অর্ডারকৃত পণ্যসমূহ</td></tr>`;

    const logoBlock = logoUrl
      ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(storeName)}" style="width:52px;height:52px;object-fit:contain;border-radius:999px;border:1.5px solid #d9ad45;background:#fff;padding:2px;" />`
      : `<div style="width:48px;height:48px;border-radius:999px;background:#06452f;color:#f6df9a;display:flex;align-items:center;justify-content:center;font-weight:bold;border:1.5px solid #d9ad45;">SY</div>`;

    win.document.write(`<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <title>অর্ডার মেমো - ${escapeHtml(orderNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #172c27; margin: 0; padding: 20px; background: #fff; }
    .box { max-width: 460px; margin: 0 auto; border: 1.5px solid #06452f; border-radius: 12px; padding: 18px; }
    .head { display: flex; align-items: center; gap: 12px; border-bottom: 1.5px solid #d9ad45; padding-bottom: 12px; }
    .meta { margin: 12px 0; font-size: 13px; line-height: 1.7; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
    th { text-align: left; padding: 6px; border-bottom: 1.5px solid #06452f; font-size: 12px; }
    .total { margin-top: 12px; text-align: right; font-size: 16px; font-weight: 700; color: #06452f; }
    .note { margin-top: 14px; background: #f6f4eb; border-left: 3px solid #d9ad45; padding: 10px 12px; font-size: 12px; line-height: 1.6; }
    @media print { body { padding: 0; } .box { border: 1px solid #ccc; } }
  </style>
</head>
<body>
  <div class="box">
    <div class="head">
      ${logoBlock}
      <div>
        <div style="font-size:18px;font-weight:700;color:#06452f;">${escapeHtml(storeName)}</div>
        <div style="font-size:12px;color:#555;">অর্ডার কনফার্মেশন মেমো</div>
      </div>
    </div>
    <div class="meta">
      <div><strong>অর্ডার নম্বর:</strong> ${escapeHtml(orderNumber)}</div>
      <div><strong>তারিখ:</strong> ${escapeHtml(dateText)}</div>
      <div><strong>পেমেন্ট পদ্ধতি:</strong> ${escapeHtml(paymentText)}</div>
      ${customerName ? `<div><strong>নাম:</strong> ${escapeHtml(customerName)}</div>` : ""}
      ${customerPhone ? `<div><strong>মোবাইল:</strong> ${escapeHtml(customerPhone)}</div>` : ""}
      ${customerAddress ? `<div><strong>ঠিকানা:</strong> ${escapeHtml(customerAddress)}</div>` : ""}
    </div>
    <table>
      <thead><tr><th>পণ্য</th><th style="text-align:center;">পরিমাণ</th><th style="text-align:right;">মোট</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="total">সর্বমোট: ৳${total.toLocaleString("bn-BD")}</div>
    <div class="note">
      <div>• ২৪ ঘণ্টার মধ্যে আমাদের একজন প্রতিনিধি আপনাকে কল দিয়ে অর্ডারটি নিশ্চিত করবেন। তখন কোনো পরিবর্তন থাকলে জানাতে পারবেন।</div>
      <div style="margin-top:4px;">• ২৪ ঘণ্টার মধ্যে কেউ যোগাযোগ না করলে অনুগ্রহ করে <strong>${STORE_PHONE}</strong> নম্বরে কল অথবা WhatsApp-এ যোগাযোগ করুন।</div>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); }</script>
</body>
</html>`);
    win.document.close();
  }

  return (
    <main className="mx-auto min-h-[75vh] max-w-xl px-4 py-10" style={{ color: "var(--ink)" }}>
      <section
        className="rounded-2xl border p-6 shadow-lg"
        style={{ background: "var(--panel)", borderColor: "var(--gold, #d9ad45)" }}
      >
        <div className="flex items-center gap-3.5 border-b pb-4" style={{ borderColor: "var(--line)" }}>
          {logoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logoUrl}
              alt={storeName}
              className="sy-flex-logo rounded-full border bg-white object-contain p-0.5"
              style={{ borderColor: "var(--gold, #d9ad45)" }}
            />
          ) : (
            <div
              className="sy-flex-logo flex shrink-0 items-center justify-center rounded-full border font-bold"
              style={{
                background: "#06452f",
                color: "#f6df9a",
                borderColor: "var(--gold, #d9ad45)",
              }}
            >
              SY
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-snug" style={{ color: "var(--ink)" }}>
              অর্ডার সফলভাবে গ্রহণ করা হয়েছে!
            </h1>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              {storeName} · অফিশিয়াল অর্ডার মেমো
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-2 rounded-xl border p-4 text-sm" style={{ borderColor: "var(--line)", background: "var(--bg)" }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span style={{ color: "var(--muted)" }}>অর্ডার নম্বর</span>
            <strong className="font-mono text-base" style={{ color: "var(--gold, #d9ad45)" }}>
              {orderNumber}
            </strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span style={{ color: "var(--muted)" }}>তারিখ</span>
            <span>{dateText}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span style={{ color: "var(--muted)" }}>পেমেন্ট পদ্ধতি</span>
            <span>{paymentText}</span>
          </div>
          {customerName && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span style={{ color: "var(--muted)" }}>কাস্টমার</span>
              <strong>{customerName}</strong>
            </div>
          )}
          {customerPhone && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span style={{ color: "var(--muted)" }}>মোবাইল</span>
              <span>{customerPhone}</span>
            </div>
          )}
          {customerAddress && (
            <div className="border-t pt-2 text-xs leading-relaxed" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
              <strong style={{ color: "var(--ink)" }}>ঠিকানা:</strong> {customerAddress}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-4 space-y-2 rounded-xl border p-3.5" style={{ borderColor: "var(--line)" }}>
            <p className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
              অর্ডারকৃত পণ্যসমূহ
            </p>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 border-t pt-2 text-sm first:border-t-0 first:pt-0"
                style={{ borderColor: "var(--line)" }}
              >
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">{item.productName}</p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    {item.variantName ? `${item.variantName} · ` : ""}পরিমাণ: {item.quantity}
                  </p>
                </div>
                <strong className="shrink-0" style={{ color: "var(--price-color)" }}>
                  ৳{item.lineTotal.toLocaleString("bn-BD")}
                </strong>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between rounded-xl px-4 py-3 text-base font-bold text-white" style={{ background: "#06452f" }}>
          <span>সর্বমোট বিল</span>
          <span className="text-[#f6df9a]">৳{total.toLocaleString("bn-BD")}</span>
        </div>

        <div
          className="mt-4 space-y-2 rounded-xl border p-4 text-xs leading-relaxed"
          style={{
            borderColor: "rgba(217, 173, 69, 0.55)",
            background: "rgba(217, 173, 69, 0.08)",
          }}
        >
          <p>
            <strong>১. ২৪ ঘণ্টার মধ্যে কনফার্মেশন কল:</strong> আমাদের একজন প্রতিনিধি ২৪ ঘণ্টার মধ্যে আপনাকে কল দিয়ে অর্ডারটি নিশ্চিত করবেন। তখন কোনো পরিবর্তনের প্রয়োজন হলে (সাইজ, কালার বা ঠিকানা) জানাতে পারবেন।
          </p>
          <p>
            <strong>২. যোগাযোগ না হলে:</strong> ২৪ ঘণ্টার মধ্যে আমাদের কোনো কর্মী যোগাযোগ না করলে অনুগ্রহ করে{" "}
            <a href={`tel:${STORE_PHONE}`} className="font-bold underline" style={{ color: "var(--gold, #d9ad45)" }}>
              {STORE_PHONE}
            </a>{" "}
            নম্বরে কল অথবা{" "}
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline text-emerald-500"
            >
              WhatsApp-এ যোগাযোগ করুন
            </a>
            ।
          </p>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handlePrintMemo}
            className="w-full rounded-xl px-4 py-3 text-sm font-bold text-white shadow transition hover:opacity-95"
            style={{ background: "#06452f", border: "1px solid #d9ad45" }}
          >
            মেমো ডাউনলোড / প্রিন্ট
          </button>
          <Link
            href="/order-tracking"
            className="flex w-full items-center justify-center rounded-xl border px-4 py-3 text-sm font-bold transition hover:opacity-90"
            style={{ borderColor: "var(--gold, #d9ad45)", color: "var(--ink)" }}
          >
            অর্ডার ট্র্যাক করুন
          </Link>
        </div>

        <div className="mt-4 text-center">
          <Link href="/shop" className="text-xs font-semibold underline" style={{ color: "var(--muted)" }}>
            ← আরও শপিং করুন
          </Link>
        </div>
      </section>
    </main>
  );
}
