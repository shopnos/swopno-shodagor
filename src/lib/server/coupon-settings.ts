import type { Firestore } from "firebase-admin/firestore";

export type CouponDiscountType = "percent" | "fixed";

export type CouponItem = {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minSubtotal: number;
  maxDiscount: number;
  expiresAt: string;
  enabled: boolean;
  usageLimit?: number;
  usedCount?: number;
};

export type CouponEvaluationResult = {
  valid: boolean;
  couponCode: string;
  discountAmount: number;
  message: string;
};

export const MAX_COUPONS = 100;

export const couponDefaults: CouponItem[] = [];

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeCode(value: unknown): string {
  return normalizeString(value).toUpperCase().replace(/\s+/g, "");
}

function normalizeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeBoolean(value: unknown, fallback = true): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function makeUniqueId(base: string, used: Set<string>): string {
  const cleaned =
    base
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "") || "coupon";
  if (!used.has(cleaned)) {
    used.add(cleaned);
    return cleaned;
  }
  let suffix = 2;
  while (used.has(`${cleaned}-${suffix}`)) {
    suffix += 1;
  }
  const unique = `${cleaned}-${suffix}`;
  used.add(unique);
  return unique;
}

function isCouponExpired(expiresAt: string, nowMs: number): boolean {
  if (!expiresAt) return false;
  const trimmed = expiresAt.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? Date.parse(`${trimmed}T23:59:59.999+06:00`)
    : Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return false;
  return nowMs > parsed;
}

export function validateCoupons(
  input: unknown
): { ok: true; data: CouponItem[] } | { ok: false; error: string } {
  const rawList = Array.isArray(input)
    ? input
    : input && typeof input === "object" && "coupons" in input
      ? (input as { coupons: unknown }).coupons
      : null;

  if (!Array.isArray(rawList)) {
    return { ok: false, error: "সঠিক কুপন তালিকা পাঠান।" };
  }

  if (rawList.length > MAX_COUPONS) {
    return {
      ok: false,
      error: `সর্বোচ্চ ${MAX_COUPONS}টি কুপন যোগ করা যাবে।`,
    };
  }

  const usedCodes = new Set<string>();
  const usedIds = new Set<string>();
  const cleaned: CouponItem[] = [];

  for (let i = 0; i < rawList.length; i += 1) {
    const item = rawList[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return {
        ok: false,
        error: `কুপন #${i + 1} এর তথ্য সঠিক নয়।`,
      };
    }

    const r = item as Record<string, unknown>;
    const code = normalizeCode(r.code);
    if (!code) {
      return {
        ok: false,
        error: `কুপন #${i + 1}: কোড খালি রাখা যাবে না।`,
      };
    }

    if (usedCodes.has(code)) {
      return {
        ok: false,
        error: `ডুপ্লিকেট কুপন কোড "${code}" পাওয়া গেছে। প্রতিটি কোড ইউনিক হতে হবে।`,
      };
    }
    usedCodes.add(code);

    const discountType: CouponDiscountType =
      r.discountType === "fixed" ? "fixed" : r.discountType === "percent" ? "percent" : ("" as CouponDiscountType);
    if (discountType !== "percent" && discountType !== "fixed") {
      return {
        ok: false,
        error: `কুপন "${code}": ছাড়ের ধরন শতাংশ (%) অথবা নির্দিষ্ট টাকা (৳) হতে হবে।`,
      };
    }

    const discountValue = normalizeNumber(r.discountValue, NaN);
    if (discountType === "percent") {
      if (!Number.isFinite(discountValue) || discountValue < 1 || discountValue > 90) {
        return {
          ok: false,
          error: `কুপন "${code}": শতাংশ ছাড় ১% থেকে ৯০% এর মধ্যে হতে হবে।`,
        };
      }
    } else if (!Number.isFinite(discountValue) || discountValue <= 0) {
      return {
        ok: false,
        error: `কুপন "${code}": নির্দিষ্ট ছাড়ের পরিমাণ ০ টাকার বেশি হতে হবে।`,
      };
    }

    const minSubtotal = normalizeNumber(r.minSubtotal, 0);
    if (!Number.isFinite(minSubtotal) || minSubtotal < 0) {
      return {
        ok: false,
        error: `কুপন "${code}": ন্যূনতম অর্ডার পরিমাণ ০ বা তার বেশি হতে হবে।`,
      };
    }

    const maxDiscount = normalizeNumber(r.maxDiscount, 0);
    if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
      return {
        ok: false,
        error: `কুপন "${code}": সর্বোচ্চ ছাড়ের পরিমাণ ০ বা তার বেশি হতে হবে।`,
      };
    }

    const expiresAt = normalizeString(r.expiresAt);
    if (expiresAt) {
      const parsed = /^\d{4}-\d{2}-\d{2}$/.test(expiresAt)
        ? Date.parse(`${expiresAt}T23:59:59.999+06:00`)
        : Date.parse(expiresAt);
      if (!Number.isFinite(parsed)) {
        return {
          ok: false,
          error: `কুপন "${code}": মেয়াদের তারিখ সঠিক নয়।`,
        };
      }
    }

    const rawUsageLimit = Number(r.usageLimit ?? 0);
    const usageLimit = Number.isFinite(rawUsageLimit)
      ? Math.max(0, Math.floor(rawUsageLimit))
      : 0;

    const rawUsedCount = Number(r.usedCount ?? 0);
    const usedCount = Number.isFinite(rawUsedCount)
      ? Math.max(0, Math.floor(rawUsedCount))
      : 0;

    const rawId = normalizeString(r.id);
    const id = makeUniqueId(rawId || code, usedIds);

    cleaned.push({
      id,
      code,
      discountType,
      discountValue,
      minSubtotal,
      maxDiscount,
      expiresAt,
      enabled: normalizeBoolean(r.enabled, true),
      usageLimit,
      usedCount,
    });
  }

  return { ok: true, data: cleaned };
}

export function evaluateCoupon(
  coupons: CouponItem[],
  rawCode: unknown,
  rawSubtotal: unknown,
  nowMs = Date.now()
): CouponEvaluationResult {
  const code = normalizeCode(rawCode);
  if (!code) {
    return {
      valid: false,
      couponCode: "",
      discountAmount: 0,
      message: "কুপন কোড লিখুন।",
    };
  }

  const subtotal = normalizeNumber(rawSubtotal, NaN);
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    return {
      valid: false,
      couponCode: code,
      discountAmount: 0,
      message: "অর্ডারের সাবটোটাল সঠিক নয়।",
    };
  }

  const coupon = coupons.find((item) => item.code.toUpperCase() === code);
  if (!coupon) {
    return {
      valid: false,
      couponCode: code,
      discountAmount: 0,
      message: "এই কুপন কোডটি সঠিক নয়।",
    };
  }

  if (!coupon.enabled) {
    return {
      valid: false,
      couponCode: coupon.code,
      discountAmount: 0,
      message: "এই কুপন কোডটি বর্তমানে বন্ধ আছে।",
    };
  }

  if (isCouponExpired(coupon.expiresAt, nowMs)) {
    return {
      valid: false,
      couponCode: coupon.code,
      discountAmount: 0,
      message: "এই কুপন কোডটির মেয়াদ শেষ হয়ে গেছে।",
    };
  }

  if (coupon.minSubtotal > 0 && subtotal < coupon.minSubtotal) {
    return {
      valid: false,
      couponCode: coupon.code,
      discountAmount: 0,
      message: `এই কুপন ব্যবহার করতে ন্যূনতম ৳${coupon.minSubtotal.toLocaleString("bn-BD")} টাকার অর্ডার করতে হবে।`,
    };
  }

  const usageLimit = Number(coupon.usageLimit ?? 0);
  const usedCount = Number(coupon.usedCount ?? 0);
  if (usageLimit > 0 && usedCount >= usageLimit) {
    return {
      valid: false,
      couponCode: code,
      discountAmount: 0,
      message: "এই কুপনের ব্যবহারের সীমা শেষ হয়ে গেছে।",
    };
  }

  let discountAmount =
    coupon.discountType === "percent"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.discountType === "percent" && coupon.maxDiscount > 0) {
    discountAmount = Math.min(discountAmount, coupon.maxDiscount);
  }

  discountAmount = Math.max(0, Math.min(Math.round(discountAmount), Math.round(subtotal)));

  return {
    valid: true,
    couponCode: coupon.code,
    discountAmount,
    message: `কুপন "${coupon.code}" প্রয়োগ হয়েছে! আপনি ৳${discountAmount.toLocaleString("bn-BD")} ছাড় পেয়েছেন।`,
  };
}

export async function readCoupons(db: Firestore): Promise<CouponItem[]> {
  try {
    const snap = await db.collection("settings").doc("coupons").get();
    if (!snap.exists) return couponDefaults;
    const raw = snap.data();
    const result = validateCoupons(raw);
    return result.ok ? result.data : couponDefaults;
  } catch {
    return couponDefaults;
  }
}

export async function writeCoupons(
  db: Firestore,
  coupons: CouponItem[],
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("coupons"),
    {
      coupons,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "coupons_updated",
    targetType: "settings",
    targetId: "coupons",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
