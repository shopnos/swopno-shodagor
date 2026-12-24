export type ReviewStatus = "pending" | "approved" | "rejected";

export interface ProductReview {
  id: string;
  productSlug: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
  updatedAt?: string;
}

export function normalizeReviewStatus(value: unknown): ReviewStatus {
  if (value === "approved" || value === "rejected" || value === "pending") {
    return value;
  }
  return "pending";
}

export function normalizeSlug(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase().slice(0, 120);
}

export function validateNewReviewInput(body: unknown): {
  ok: boolean;
  error?: string;
  data?: {
    productSlug: string;
    productName: string;
    customerName: string;
    rating: number;
    comment: string;
  };
} {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "সঠিক তথ্য পাঠান।" };
  }
  const input = body as Record<string, unknown>;
  const productSlug = normalizeSlug(input.productSlug);
  const productName = typeof input.productName === "string" ? input.productName.trim().slice(0, 160) : "";
  const customerName = typeof input.customerName === "string" ? input.customerName.trim().slice(0, 80) : "";
  const comment = typeof input.comment === "string" ? input.comment.trim().slice(0, 1000) : "";
  const rawRating = Number(input.rating);
  const rating = Number.isFinite(rawRating) ? Math.round(rawRating) : 0;

  if (!productSlug) {
    return { ok: false, error: "পণ্য শনাক্ত করা যায়নি।" };
  }
  if (customerName.length < 2) {
    return { ok: false, error: "আপনার নাম কমপক্ষে ২ অক্ষরের হতে হবে।" };
  }
  if (rating < 1 || rating > 5) {
    return { ok: false, error: "১ থেকে ৫ এর মধ্যে রেটিং দিন।" };
  }
  if (comment.length < 5) {
    return { ok: false, error: "মতামত কমপক্ষে ৫ অক্ষরের হতে হবে।" };
  }

  return {
    ok: true,
    data: {
      productSlug,
      productName: productName || productSlug,
      customerName,
      rating,
      comment,
    },
  };
}

export function computeReviewSummary(reviews: ProductReview[]) {
  const total = reviews.length;
  const pending = reviews.filter((r) => r.status === "pending").length;
  const approvedList = reviews.filter((r) => r.status === "approved");
  const rejected = reviews.filter((r) => r.status === "rejected").length;
  const approved = approvedList.length;
  const averageRating =
    approved > 0
      ? Number(
          (
            approvedList.reduce((sum, item) => sum + item.rating, 0) / approved
          ).toFixed(1)
        )
      : 0;

  return { total, pending, approved, rejected, averageRating };
}
