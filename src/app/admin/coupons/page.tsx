"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type DiscountType = "percent" | "fixed";

type CouponItem = {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minSubtotal: number;
  maxDiscount: number;
  expiresAt: string;
  usageLimit?: number;
  usedCount?: number;
  enabled: boolean;
};

function createEmptyCoupon(): CouponItem {
  return {
    id: `coupon-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code: "",
    discountType: "percent",
    discountValue: 10,
    minSubtotal: 0,
    maxDiscount: 0,
    expiresAt: "",
    usageLimit: 0,
    usedCount: 0,
    enabled: true,
  };
}

export default function AdminCouponsPage() {
  const { user, loading: authLoading } = useAuth();
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let cancelled = false;
    (async () => {
      try {
        if (!auth?.currentUser) {
          throw new Error("আবার Admin account দিয়ে লগইন করুন।");
        }
        const token = await auth.currentUser.getIdToken();
        const res = await fetch("/api/admin/coupons", {
          cache: "no-store",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "কুপন তালিকা লোড করা যায়নি।");
        if (!cancelled) {
          setCoupons(Array.isArray(data.coupons) ? data.coupons : []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "কুপন তালিকা লোড করা যায়নি।");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  function addCoupon() {
    setMessage("");
    setError("");
    setCoupons((prev) => [...prev, createEmptyCoupon()]);
  }

  function updateCoupon(id: string, patch: Partial<CouponItem>) {
    setMessage("");
    setCoupons((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function deleteCoupon(id: string) {
    setMessage("");
    setCoupons((prev) => prev.filter((item) => item.id !== id));
  }

  async function saveCoupons() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (!auth?.currentUser) {
        throw new Error("আবার Admin account দিয়ে লগইন করুন।");
      }
      const token = await auth.currentUser.getIdToken();
      const res = await fetch("/api/admin/coupons", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: JSON.stringify({ coupons }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "কুপন সংরক্ষণ করা যায়নি।");
      }
      setCoupons(Array.isArray(data.coupons) ? data.coupons : coupons);
      setMessage("কুপন ও প্রমো কোড সফলভাবে সংরক্ষণ হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "কুপন সংরক্ষণ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            শুধু Super Admin ও Manager কুপন সেটিংস দেখতে ও পরিবর্তন করতে পারবেন।
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href="/admin/settings"
            className="text-xs font-semibold text-[var(--green)] hover:underline"
          >
            ← স্টোর সেটিংসে ফিরে যান
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--green)]">
            কুপন ও প্রমো কোড
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            চেকআউটে কাস্টমারের জন্য শতাংশ (%) বা নির্দিষ্ট টাকার (৳) ছাড় কোড তৈরি ও পরিচালনা করুন।
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={addCoupon}>
            + নতুন কুপন যোগ করুন
          </Button>
          <Button variant="primary" disabled={saving || loading} onClick={saveCoupons}>
            {saving ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সেভ করুন"}
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 rounded-lg bg-[#e3f5ec] p-3 text-sm text-[#065f46]">
          {message}
        </p>
      )}

      {loading ? (
        <p className="rounded-xl border border-[var(--line)] bg-white p-8 text-center text-sm text-[var(--muted)]">
          কুপন তালিকা লোড হচ্ছে...
        </p>
      ) : coupons.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-white p-10 text-center">
          <p className="text-sm text-[var(--muted)]">এখনো কোনো কুপন যোগ করা হয়নি।</p>
          <div className="mt-4">
            <Button variant="primary" onClick={addCoupon}>
              + প্রথম কুপন যোগ করুন
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {coupons.map((coupon, index) => {
            const used = Number(coupon.usedCount ?? 0);
            const limit = Number(coupon.usageLimit ?? 0);
            const limitReached = limit > 0 && used >= limit;

            return (
              <section
                key={coupon.id}
                className="rounded-xl border border-[var(--line)] bg-white p-5 shadow-sm"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[var(--ink)]">
                    কুপন #{index + 1} {coupon.code ? `(${coupon.code})` : ""}
                  </h2>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        limitReached
                          ? "border border-[#f2c6c2] bg-red-50 text-[#b42318]"
                          : "bg-[#e3f5ec] text-[#065f46]"
                      }`}
                    >
                      ব্যবহৃত: {used} / {limit > 0 ? limit : "আনলিমিটেড"}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={coupon.enabled}
                        onChange={(e) => updateCoupon(coupon.id, { enabled: e.target.checked })}
                      />
                      {coupon.enabled ? "চালু" : "বন্ধ"}
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteCoupon(coupon.id)}
                      className="rounded-lg border border-[#f2c6c2] px-3 py-1.5 text-xs font-semibold text-[#b42318] hover:bg-red-50"
                    >
                      ডিলিট
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    কুপন কোড
                    <input
                      type="text"
                      value={coupon.code}
                      onChange={(e) =>
                        updateCoupon(coupon.id, { code: e.target.value.toUpperCase() })
                      }
                      placeholder="যেমন: EID10"
                      className="mt-1 w-full rounded-lg border border-[var(--line)] p-2.5 text-sm uppercase"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    ছাড়ের ধরন
                    <select
                      value={coupon.discountType}
                      onChange={(e) =>
                        updateCoupon(coupon.id, {
                          discountType: e.target.value as DiscountType,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] p-2.5 text-sm"
                    >
                      <option value="percent">শতাংশ (%)</option>
                      <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    ছাড়ের পরিমাণ {coupon.discountType === "percent" ? "(%)" : "(৳)"}
                    <input
                      type="number"
                      min={coupon.discountType === "percent" ? 1 : 1}
                      max={coupon.discountType === "percent" ? 90 : undefined}
                      value={coupon.discountValue}
                      onChange={(e) =>
                        updateCoupon(coupon.id, {
                          discountValue: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] p-2.5 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    ন্যূনতম অর্ডার (৳)
                    <input
                      type="number"
                      min={0}
                      value={coupon.minSubtotal}
                      onChange={(e) =>
                        updateCoupon(coupon.id, {
                          minSubtotal: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] p-2.5 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    সর্বোচ্চ ছাড় (৳, ০ = সীমাহীন)
                    <input
                      type="number"
                      min={0}
                      value={coupon.maxDiscount}
                      onChange={(e) =>
                        updateCoupon(coupon.id, {
                          maxDiscount: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] p-2.5 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    মেয়াদ শেষের তারিখ (ঐচ্ছিক)
                    <input
                      type="date"
                      value={coupon.expiresAt}
                      onChange={(e) =>
                        updateCoupon(coupon.id, { expiresAt: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] p-2.5 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    সর্বোচ্চ ব্যবহারের সীমা (০ = আনলিমিটেড)
                    <input
                      type="number"
                      min={0}
                      value={coupon.usageLimit ?? 0}
                      onChange={(e) =>
                        updateCoupon(coupon.id, {
                          usageLimit: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] p-2.5 text-sm"
                    />
                  </label>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
