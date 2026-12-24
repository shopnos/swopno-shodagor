"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface PublicReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export function ProductReviews({
  productSlug,
  productName,
}: {
  productSlug: string;
  productName: string;
}) {
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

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
      .catch(() => {
        // ignore network errors silently on initial load
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productSlug]);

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
          productSlug,
          productName,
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
      className="mt-8 space-y-6 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink)]">গ্রাহকের রিভিউ ও রেটিং</h2>
          <p className="text-xs text-[var(--muted)]">
            {count > 0
              ? `মোট ${count.toLocaleString("bn-BD")}টি অনুমোদিত রিভিউ`
              : "এখনও কোনো অনুমোদিত রিভিউ নেই।"}
          </p>
        </div>
        {count > 0 && (
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--cream)] px-3 py-1.5 text-sm font-bold text-[var(--green)]">
            <span aria-hidden="true" className="text-[#b45309]">★</span>
            <span>{averageRating.toLocaleString("bn-BD")} / ৫</span>
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-[var(--muted)]">রিভিউ লোড হচ্ছে...</p>
      ) : reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--ink)]">
                  {item.customerName}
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

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--cream)]/40 p-4"
      >
        <h3 className="text-sm font-bold text-[var(--ink)]">আপনার রিভিউ লিখুন</h3>

        {error && (
          <div className="rounded-lg border border-[#f2c6c2] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b]">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-xs text-[#166534]">
            {success}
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

        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "জমা হচ্ছে..." : "রিভিউ জমা দিন"}
        </Button>
      </form>
    </section>
  );
}
