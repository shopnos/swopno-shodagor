"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface PublicReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedPurchase?: boolean;
}

export function ProductReviews({
  productId,
  productSlug,
  productName,
}: {
  productId?: string;
  productSlug: string;
  productName: string;
}) {
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [panelOpen, setPanelOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [checking, setChecking] = useState(false);
  const [eligible, setEligible] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!productSlug) return;
    let cancelled = false;

    fetch(`/api/store/reviews?productSlug=${encodeURIComponent(productSlug)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          reviews?: PublicReview[];
          averageRating?: number;
          count?: number;
        };
        if (!res.ok || cancelled) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setAverageRating(typeof data.averageRating === "number" ? data.averageRating : 0);
        setCount(typeof data.count === "number" ? data.count : 0);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productSlug]);

  async function handleVerifyOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChecking(true);
    setCheckMessage("");
    setError("");
    setEligible(false);

    try {
      const params = new URLSearchParams({
        productSlug,
        checkPhone: phone.trim(),
      });
      if (productId) params.set("productId", productId);
      const res = await fetch(`/api/store/reviews?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as {
        eligible?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "অর্ডার যাচাই করা যায়নি।");
      }
      if (data.eligible) {
        setEligible(true);
        setCheckMessage(data.message || "অর্ডার যাচাই হয়েছে! এখন আপনার রিভিউ লিখুন।");
      } else {
        setEligible(false);
        setCheckMessage(
          data.message || "এই পণ্যটি ডেলিভারি সম্পন্ন হলে তবেই রিভিউ দিতে পারবেন।"
        );
      }
    } catch (err) {
      setCheckMessage(err instanceof Error ? err.message : "অর্ডার যাচাই করা যায়নি।");
    } finally {
      setChecking(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/store/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          productSlug,
          productName,
          phone: phone.trim(),
          customerName,
          rating,
          comment,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "রিভিউ জমা দেওয়া যায়নি।");
      }
      setSuccess(
        data.message ||
          "ধন্যবাদ! আপনার রিভিউটি অ্যাডমিন অনুমোদনের পর এখানে দেখানো হবে।"
      );
      setCustomerName("");
      setRating(5);
      setComment("");
      setEligible(false);
      setPanelOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "রিভিউ জমা দেওয়া যায়নি।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="গ্রাহকের রিভিউ ও রেটিং"
      style={{ gridColumn: "1 / -1" }}
      className="product-reviews mt-8 space-y-5 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink)]">গ্রাহকের রিভিউ ও রেটিং</h2>
          <p className="text-xs text-[var(--muted)]">
            {count > 0
              ? `মোট ${count.toLocaleString("bn-BD")}টি অনুমোদিত রিভিউ`
              : "এখনও কোনো অনুমোদিত রিভিউ নেই।"}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {count > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cream)] px-3 py-1.5 text-sm font-bold text-[var(--green)]">
              <span aria-hidden="true" className="text-[#b45309]">★</span>
              <span>{averageRating.toLocaleString("bn-BD")} / ৫</span>
            </div>
          )}
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setPanelOpen((prev) => !prev);
              setError("");
              setCheckMessage("");
            }}
            className="shop-compact-btn"
          >
            {panelOpen ? "বন্ধ করুন" : "রিভিউ লিখুন"}
          </Button>
        </div>
      </div>

      {success && (
        <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-xs text-[#166534]">
          {success}
        </div>
      )}

      {panelOpen && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--cream)]/40 p-4 space-y-4">
          {!eligible ? (
            <form onSubmit={handleVerifyOrder} className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  ডেলিভারড অর্ডার যাচাই করুন
                </h3>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  শুধুমাত্র এই পণ্যটি ডেলিভারি পেয়েছেন এমন গ্রাহকরাই রিভিউ দিতে পারবেন।
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="অর্ডারের মোবাইল নম্বর (যেমন: 01XXXXXXXXX)"
                  className="shop-compact-input flex-1 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--green2)]"
                />
                <Button type="submit" variant="primary" disabled={checking} className="shop-compact-btn">
                  {checking ? "যাচাই হচ্ছে..." : "যাচাই করুন"}
                </Button>
              </div>
              {checkMessage && (
                <p className="text-xs font-medium text-[#991b1b]">{checkMessage}</p>
              )}
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ink)]">আপনার রিভিউ লিখুন</h3>
                <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-[11px] font-bold text-[#166534]">
                  ✓ ডেলিভারড অর্ডার যাচাইকৃত
                </span>
              </div>

              {error && (
                <div className="rounded-lg border border-[#f2c6c2] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b]">
                  {error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="review-customer-name"
                    className="mb-1 block text-xs font-bold text-[var(--ink)]"
                  >
                    আপনার নাম
                  </label>
                  <input
                    id="review-customer-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="যেমন: তানিয়া ইসলাম"
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--green2)]"
                  />
                </div>
                <div>
                  <span className="mb-1 block text-xs font-bold text-[var(--ink)]">রেটিং</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`${star} স্টার`}
                        aria-pressed={rating === star}
                        onClick={() => setRating(star)}
                        className={`rounded-lg border px-2.5 py-1.5 text-sm font-bold transition ${
                          star <= rating
                            ? "border-[#d97706] bg-[#fef3c7] text-[#b45309]"
                            : "border-[var(--border)] bg-white text-[var(--muted)]"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="mb-1 block text-xs font-bold text-[var(--ink)]"
                >
                  মতামত
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="পণ্যটি কেমন লেগেছে লিখুন..."
                  className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--green2)]"
                />
              </div>

              <Button type="submit" variant="primary" disabled={submitting} className="shop-compact-btn">
                {submitting ? "জমা হচ্ছে..." : "রিভিউ জমা দিন"}
              </Button>
            </form>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--muted)]">রিভিউ লোড হচ্ছে...</p>
      ) : reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((item) => (
            <article
              key={item.id}
              className="review-card rounded-xl border border-[var(--border)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--ink)]">
                  {item.customerName}
                  {item.verifiedPurchase && (
                    <span className="ml-2 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                      ✓ ক্রেতা
                    </span>
                  )}
                </span>
                <span className="text-xs font-bold text-[#b45309]">
                  {"★".repeat(item.rating)}
                  {"☆".repeat(Math.max(0, 5 - item.rating))}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{item.comment}</p>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
