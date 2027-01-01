"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { getAdminProduct } from "@/lib/catalog/admin-api";
import { auth } from "@/lib/firebase/client";

type Row = {
  id: string;
  name: string;
  sku: string;
  type: string;
  status: string;
  stock: number;
};

type VariantChip = {
  label: string;
  stock: number;
};

function extractStockBreakdown(detail: unknown): VariantChip[] {
  if (!detail || typeof detail !== "object") return [];
  const data = detail as Record<string, unknown>;
  const chips: VariantChip[] = [];

  if (Array.isArray(data.variants) && data.variants.length > 0) {
    for (const v of data.variants) {
      if (!v || typeof v !== "object") continue;
      const vr = v as Record<string, unknown>;
      const color = String(vr.colorName ?? vr.color ?? "").trim();
      const size = String(vr.size ?? vr.sizeName ?? "").trim();
      const name = String(vr.name ?? vr.label ?? "").trim();
      const label = [color, size].filter(Boolean).join(" / ") || name || String(vr.sku ?? "ভ্যারিয়েন্ট");
      const stock = Math.max(0, Number(vr.stockQuantity ?? vr.stock ?? vr.quantity ?? 0) - Number(vr.reservedQuantity ?? 0));
      chips.push({ label, stock: Number.isFinite(stock) ? stock : 0 });
    }
    return chips;
  }

  if (Array.isArray(data.colors) && data.colors.length > 0) {
    for (const c of data.colors) {
      if (!c || typeof c !== "object") continue;
      const cr = c as Record<string, unknown>;
      const colorName = String(cr.name ?? cr.label ?? "").trim();
      if (Array.isArray(cr.sizes) && cr.sizes.length > 0) {
        for (const s of cr.sizes) {
          if (!s || typeof s !== "object") continue;
          const sr = s as Record<string, unknown>;
          const sizeName = String(sr.size ?? sr.name ?? sr.label ?? "").trim();
          const label = [colorName, sizeName].filter(Boolean).join(" / ") || "সাইজ";
          const stock = Math.max(0, Number(sr.stockQuantity ?? cr.stockQuantity ?? sr.stock ?? sr.quantity ?? 0) - Number(sr.reservedQuantity ?? cr.reservedQuantity ?? 0));
          chips.push({ label, stock: Number.isFinite(stock) ? stock : 0 });
        }
      } else if (cr.stockQuantity !== undefined || cr.stock !== undefined) {
        const stock = Math.max(0, Number(cr.stockQuantity ?? cr.stock ?? 0) - Number(cr.reservedQuantity ?? 0));
        chips.push({ label: colorName || "কালার", stock: Number.isFinite(stock) ? stock : 0 });
      }
    }
    return chips;
  }
  if (data.stockQuantity !== undefined || data.stock !== undefined) { const stock = Math.max(0, Number(data.stockQuantity ?? data.stock ?? 0) - Number(data.reservedQuantity ?? 0)); chips.push({ label: String(data.sku ?? "Stock"), stock: Number.isFinite(stock) ? stock : 0 }); }
  
  return chips;
}

export default function InventoryPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [stats, setStats] = useState({ count: 0, totalAvailable: 0, lowStock: 0, outOfStock: 0 });
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<string, unknown>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    (async () => {
      try {
        const token = await auth!.currentUser!.getIdToken();
        const r = await fetch("/api/admin/inventory", {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setRows(Array.isArray(d.products) ? d.products : []);
        setStats(d);
      } catch (e) {
        setError(e instanceof Error ? e.message : "রিপোর্ট লোড হয়নি।");
      }
    })();
  }, [loading, user]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku ?? "").toLowerCase().includes(q)
    );
  }, [rows, search]);

  async function toggleExpand(p: Row) {
    if (expandedId === p.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(p.id);
    if (p.id in detailsCache) return;

    setLoadingId(p.id);
    try {
      const detail = await getAdminProduct(p.id);
      setDetailsCache((prev) => ({ ...prev, [p.id]: detail }));
    } catch {
      setDetailsCache((prev) => ({ ...prev, [p.id]: null }));
    } finally {
      setLoadingId((prev) => (prev === p.id ? null : prev));
    }
  }

  if (loading || !user) return <main className="p-8">যাচাই হচ্ছে...</main>;
  if (user.role !== "super_admin" && user.role !== "manager") return <main className="p-8">অনুমতি নেই।</main>;

  return (
    <main className="min-h-screen p-4" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-semibold"
            style={{ background: "var(--panel)", border: "1px solid var(--line)", color: "var(--ink)" }}
          >
            ← ড্যাশবোর্ডে ফিরুন
          </Link>
        </div>

        <h1 className="mt-4 text-2xl font-bold">স্টক ও ইনভেন্টরি রিপোর্ট</h1>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["পণ্য", stats.count],
            ["উপলভ্য স্টক", stats.totalAvailable],
            ["কম স্টক (১-৫)", stats.lowStock],
            ["স্টক শেষ", stats.outOfStock],
          ].map(([k, v]) => (
            <div
              key={String(k)}
              className="rounded-lg p-4"
              style={{ background: "var(--panel)", border: "1px solid var(--line)" }}
            >
              <p className="text-xs" style={{ color: "var(--muted)" }}>{k}</p>
              <b className="text-xl">{Number(v).toLocaleString("bn-BD")}</b>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="পণ্যের নাম বা SKU খুঁজুন..."
            className="w-full rounded-lg px-3 py-2 text-sm outline-none sm:max-w-sm"
            style={{ background: "var(--panel)", border: "1px solid var(--line)", color: "var(--ink)" }}
          />
        </div>

        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

        <div
          className="mt-4 overflow-x-auto rounded-lg"
          style={{ background: "var(--panel)", border: "1px solid var(--line)" }}
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--line)" }}>
                <th className="p-3">পণ্য</th>
                <th className="p-3">SKU</th>
                <th className="p-3">ধরন</th>
                <th className="p-3">স্টক</th>
                <th className="p-3">অবস্থা</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((p) => {
                const isExpanded = expandedId === p.id;
                const detail = detailsCache[p.id];
                const chips = extractStockBreakdown(detail);
                const isLoadingDetail = loadingId === p.id;

                return (
                  <Fragment key={p.id}>
                    <tr
                      onClick={() => void toggleExpand(p)}
                      className="cursor-pointer transition-colors hover:opacity-85"
                      style={{ borderBottom: "1px solid var(--line)" }}
                    >
                      <td className="p-3 font-medium">
                        <span className="mr-2 text-xs" style={{ color: "var(--muted)" }}>
                          {isExpanded ? "▼" : "▶"}
                        </span>
                        {p.name}
                      </td>
                      <td className="p-3">{p.sku || "ভ্যারিয়েশন"}</td>
                      <td className="p-3">{p.type}</td>
                      <td className="p-3 font-semibold">{p.stock.toLocaleString("bn-BD")}</td>
                      <td className="p-3">
                        {p.stock === 0 ? "স্টক শেষ" : p.stock <= 5 ? "কম স্টক" : p.status}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr style={{ borderBottom: "1px solid var(--line)", background: "var(--bg)" }}>
                        <td colSpan={5} className="p-4">
                          {isLoadingDetail ? (
                            <p className="text-xs" style={{ color: "var(--muted)" }}>ভ্যারিয়েশন স্টক লোড হচ্ছে...</p>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap gap-2">
                                {chips.length > 0 ? (
                                  chips.map((c, idx) => (
                                    <span
                                      key={idx}
                                      className="rounded-full px-3 py-1 text-xs font-semibold"
                                      style={{
                                        background: "var(--panel)",
                                        border: "1px solid var(--line)",
                                        color: c.stock === 0 ? "#b91c1c" : c.stock <= 5 ? "#b45309" : "var(--ink)",
                                      }}
                                    >
                                      {c.label}: {c.stock.toLocaleString("bn-BD")} টি
                                    </span>
                                  ))
                                ) : (
                                  <span
                                    className="rounded-full px-3 py-1 text-xs font-semibold"
                                    style={{
                                      background: "var(--panel)",
                                      border: "1px solid var(--line)",
                                      color: "var(--ink)",
                                    }}
                                  >
                                    মোট স্টক: {p.stock.toLocaleString("bn-BD")} টি
                                  </span>
                                )}
                              </div>
                              <Link
                                href={`/admin/products/${p.id}/edit`}
                                onClick={(e) => e.stopPropagation()}
                                className="rounded-lg bg-[#06452f] px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                স্টক সম্পাদনা
                              </Link>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}

              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-sm" style={{ color: "var(--muted)" }}>
                    কোনো পণ্য পাওয়া যায়নি।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
