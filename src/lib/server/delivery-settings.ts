export type DeliveryZone = "dhaka_city" | "dhaka_suburb" | "outside_dhaka";

export type DeliverySettings = {
  baseWeightKg: number;
  dhakaCityBase: number;
  dhakaSuburbBase: number;
  outsideDhakaBase: number;
  extraPerKgEnabled: boolean;
  extraPerKgRate: number;
  freeDeliveryEnabled: boolean;
  freeDeliveryMinSubtotal: number;
  codEnabled: boolean;
};

export const deliveryDefaults: DeliverySettings = {
  baseWeightKg: 1,
  dhakaCityBase: 70,
  dhakaSuburbBase: 100,
  outsideDhakaBase: 120,
  extraPerKgEnabled: false,
  extraPerKgRate: 20,
  freeDeliveryEnabled: false,
  freeDeliveryMinSubtotal: 3000,
  codEnabled: true,
};

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function validateDeliverySettings(
  input: unknown
): { ok: true; data: DeliverySettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক ডেলিভারি সেটিংস তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;

  const baseWeightKg = toFiniteNumber(raw.baseWeightKg);
  if (baseWeightKg === null || baseWeightKg <= 0 || baseWeightKg > 100) {
    return { ok: false, error: "বেস ওজন ০ এর বেশি এবং ১০০ কেজির মধ্যে হতে হবে।" };
  }

  const dhakaCityBase = toFiniteNumber(raw.dhakaCityBase);
  if (dhakaCityBase === null || dhakaCityBase < 0 || dhakaCityBase > 10000) {
    return { ok: false, error: "ঢাকা সিটির ডেলিভারি চার্জ সঠিক নয়।" };
  }

  const dhakaSuburbBase = toFiniteNumber(raw.dhakaSuburbBase);
  if (dhakaSuburbBase === null || dhakaSuburbBase < 0 || dhakaSuburbBase > 10000) {
    return { ok: false, error: "ঢাকার আশপাশের ডেলিভারি চার্জ সঠিক নয়।" };
  }

  const outsideDhakaBase = toFiniteNumber(raw.outsideDhakaBase);
  if (outsideDhakaBase === null || outsideDhakaBase < 0 || outsideDhakaBase > 10000) {
    return { ok: false, error: "ঢাকার বাইরের ডেলিভারি চার্জ সঠিক নয়।" };
  }

  const extraPerKgRate = toFiniteNumber(raw.extraPerKgRate);
  if (extraPerKgRate === null || extraPerKgRate < 0 || extraPerKgRate > 5000) {
    return { ok: false, error: "অতিরিক্ত প্রতি কেজি চার্জ সঠিক নয়।" };
  }

  const freeDeliveryMinSubtotal = toFiniteNumber(raw.freeDeliveryMinSubtotal);
  if (freeDeliveryMinSubtotal === null || freeDeliveryMinSubtotal < 0 || freeDeliveryMinSubtotal > 1000000) {
    return { ok: false, error: "ফ্রি ডেলিভারির ন্যূনতম অর্ডার পরিমাণ সঠিক নয়।" };
  }

  return {
    ok: true,
    data: {
      baseWeightKg,
      dhakaCityBase: Math.round(dhakaCityBase),
      dhakaSuburbBase: Math.round(dhakaSuburbBase),
      outsideDhakaBase: Math.round(outsideDhakaBase),
      extraPerKgEnabled: Boolean(raw.extraPerKgEnabled),
      extraPerKgRate: Math.round(extraPerKgRate),
      freeDeliveryEnabled: Boolean(raw.freeDeliveryEnabled),
      freeDeliveryMinSubtotal: Math.round(freeDeliveryMinSubtotal),
      codEnabled: raw.codEnabled === undefined ? true : Boolean(raw.codEnabled),
    },
  };
}

export function calculateDeliveryFee(
  settings: DeliverySettings,
  zone: DeliveryZone,
  weightKg = 1,
  subtotal = 0
): number {
  if (
    settings.freeDeliveryEnabled &&
    settings.freeDeliveryMinSubtotal >= 0 &&
    subtotal >= settings.freeDeliveryMinSubtotal
  ) {
    return 0;
  }

  const base =
    zone === "dhaka_city"
      ? settings.dhakaCityBase
      : zone === "dhaka_suburb"
        ? settings.dhakaSuburbBase
        : settings.outsideDhakaBase;

  if (!settings.extraPerKgEnabled || weightKg <= settings.baseWeightKg) {
    return base;
  }

  const extraKg = Math.ceil(weightKg - settings.baseWeightKg);
  return base + extraKg * settings.extraPerKgRate;
}
