"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

type ReviewStatus = "pending" | "approved" | "rejected";

interface ReviewItem {
  id: string;
  productSlug: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
}

interface ReviewSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  averageRating: number;
}

const STATUS_BADGE: Record<ReviewStatus, { label: string; cls: string }> = {
  pending: { label: "অপেক্ষমাণ", cls: "bg-[#fef3c7] text-[#92400e]" },
  approved: { label: "অনুমোদিত", cls: "bg-[#dcfce7] text-[#166534]" },
  rejected: { label: "বাতিল", cls: "bg-[#fee2e2] text-[#991b1b]" },
};

function computeSummary(items: ReviewItem[]): ReviewSummary {
  const total = items.length;
  const pending = items.filter((r) => r.status === "pending").length;
  const approvedList = items.filter((r) => r.status === "approved");
  const rejected = items.filter((r) => r.status === "rejected").length;
  const approved = approvedList.length;
  const averageRating =
    approved > 0
      ? Number((approvedList.reduce((s, r) => s + r.rating, 0) / approved).toFixed(1))
      : 0;
  return { total, pending, approved, rejected, averageRating };
}

export default function AdminReviewsPage() {
  const { user, loading: authLoading } = useAuth();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | ReviewStatus>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "super_admin" && user.role !== "manager")) return;

    let cancelled = false;
    fetch("/api/admin/reviews", { cache: "no-store", credentials: "include" })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          reviews?: ReviewItem[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || "রিভিউ তালিকা লোড করা যায়নি।");
        }
        if (!cancelled) {
          setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "রিভিউ তালিকা লোড করা যায়নি।");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const summary = useMemo(() => computeSummary(reviews), [reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((item) => {
      if (filterStatus !== "all" && item.status !== filterStatus) return false;
      if (!q) return true;
      return (
        item.productName.toLowerCase().includes(q) ||
        item.productSlug.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.comment.toLowerCase().includes(q)
      );
    });
  }, [reviews, filterStatus, search]);

  async function updateStatus(id: string, status: ReviewStatus) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, status }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "স্ট্যাটাস আপডেট করা যায়নি।");

      setReviews((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      setNotice("রিভিউ স্ট্যাটাস আপডেট হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "স্ট্যাটাস আপডেট করা যায়নি।");
    } finally {
      setBusyId(null);
    }
  }

  async function removeReview(id: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "রিভিউ মুছে ফেলা যায়নি।");

      setReviews((prev) => prev.filter((item) => item.id !== id));
      setNotice("রিভিউ মুছে ফেলা হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "রিভিউ মুছে ফেলা যায়নি।");
    } finally {
      setBusyId(null);
    }
  }

  if (authLoading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#991b1b]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            এই পেজটি শুধু Super Admin ও Manager দেখতে পারবেন।
          </p>
          <div className="mt-4">
            <Link
              href="/admin/dashboard"
              className="text-sm font-bold text-[var(--green)] underline"
            >
              ড্যাশবোর্ডে ফিরে যান
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)]">রিভিউ ও রেটিং</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            গ্রাহকদের পণ্যের রিভিউ অনুমোদন, বাতিল বা মুছে ফেলুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/settings"
            className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--green2)]"
          >
            ← সেটিংস
          </Link>
          <Link
            href="/admin/dashboard"
            className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--green2)]"
          >
            ড্যাশবোর্ড
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">মোট রিভিউ</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink)]">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">অপেক্ষমাণ</p>
          <p className="mt-1 text-2xl font-bold text-[#92400e]">{summary.pending}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">অনুমোদিত</p>
          <p className="mt-1 text-2xl font-bold text-[#166534]">{summary.approved}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">গড় রেটিং</p>
          <p className="mt-1 text-2xl font-bold text-[var(--green)]">
            {summary.averageRating > 0 ? `${summary.averageRating} / 5` : "—"}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#f2c6c2] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-sm text-[#166534]">
          {notice}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((st) => {
            const active = filterStatus === st;
            const label =
              st === "all"
                ? "সবগুলো"
                : st === "pending"
                  ? "অপেক্ষমাণ"
                  : st === "approved"
                    ? "অনুমোদিত"
                    : "বাতিল";
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[var(--green)] text-white"
                    : "border border-[var(--border)] bg-white text-[var(--muted)] hover:border-[var(--green2)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="পণ্য, গ্রাহক বা মন্তব্য খুঁজুন..."
          className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--green2)] sm:max-w-xs"
        />
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-white p-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--muted)]">রিভিউ লোড হচ্ছে...</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--muted)]">
            কোনো রিভিউ পাওয়া যায়নি।
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const badge = STATUS_BADGE[item.status];
              const isBusy = busyId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-lg border border-[var(--border)] p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--ink)]">
                          {item.customerName}
                        </span>
                        <span className="text-xs font-bold text-[#b45309]">
                          {"★".repeat(item.rating)}
                          {"☆".repeat(Math.max(0, 5 - item.rating))}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        পণ্য: <span className="font-semibold">{item.productName}</span> (
                        {item.productSlug})
                      </p>
                      <p className="mt-2 text-sm leading-6 text-[var(--ink)]">
                        {item.comment}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== "approved" && (
                        <Button
                          variant="primary"
                          disabled={isBusy}
                          onClick={() => updateStatus(item.id, "approved")}
                        >
                          অনুমোদন
                        </Button>
                      )}
                      {item.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateStatus(item.id, "rejected")}
                          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[#92400e] hover:bg-[#fef3c7] disabled:opacity-50"
                        >
                          বাতিল
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => removeReview(item.id)}
                        className="rounded-lg border border-[#f2c6c2] px-3 py-1.5 text-xs font-bold text-[#991b1b] hover:bg-[#fef2f2] disabled:opacity-50"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
