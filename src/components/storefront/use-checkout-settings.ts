"use client";

import { useEffect, useState } from "react";

export type DeliveryZoneKey = "dhaka" | "nearby" | "outside";
export type PaymentAccountType = "personal" | "merchant" | "agent";
export type MfsMethodKey = "bkash" | "nagad" | "rocket";
export type PaymentMethodKey = "cod" | MfsMethodKey;

export type CheckoutDeliverySettings = {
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

export type CodPaymentSettings = {
  enabled: boolean;
  label: string;
  instructions: string;
};

export type MfsPaymentSettings = {
  enabled: boolean;
  accountType: PaymentAccountType;
  accountNumber: string;
  accountName: string;
  instructions: string;
  requireTrxId: boolean;
  extraChargePercent: number;
};

export type CheckoutPaymentSettings = {
  cod: CodPaymentSettings;
  bkash: MfsPaymentSettings;
  nagad: MfsPaymentSettings;
  rocket: MfsPaymentSettings;
};

export const DEFAULT_DELIVERY_SETTINGS: CheckoutDeliverySettings = {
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

export const DEFAULT_PAYMENT_SETTINGS: CheckoutPaymentSettings = {
  cod: {
    enabled: true,
    label: "ক্যাশ অন ডেলিভারি (COD)",
    instructions: "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।",
  },
  bkash: {
    enabled: false,
    accountType: "personal",
    accountNumber: "",
    accountName: "",
    instructions: "",
    requireTrxId: true,
    extraChargePercent: 0,
  },
  nagad: {
    enabled: false,
    accountType: "personal",
    accountNumber: "",
    accountName: "",
    instructions: "",
    requireTrxId: true,
    extraChargePercent: 0,
  },
  rocket: {
    enabled: false,
    accountType: "personal",
    accountNumber: "",
    accountName: "",
    instructions: "",
    requireTrxId: true,
    extraChargePercent: 0,
  },
};

export const MFS_METHOD_LABELS: Record<MfsMethodKey, string> = {
  bkash: "বিকাশ",
  nagad: "নগদ",
  rocket: "রকেট",
};

export const ACCOUNT_TYPE_LABELS: Record<PaymentAccountType, string> = {
  personal: "পার্সোনাল",
  merchant: "মার্চেন্ট",
  agent: "এজেন্ট",
};

export function computeCheckoutDeliveryFee(
  settings: CheckoutDeliverySettings,
  zone: DeliveryZoneKey,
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
    zone === "dhaka"
      ? settings.dhakaCityBase
      : zone === "nearby"
        ? settings.dhakaSuburbBase
        : settings.outsideDhakaBase;

  if (!settings.extraPerKgEnabled || weightKg <= settings.baseWeightKg) {
    return base;
  }

  const extraKg = Math.ceil(weightKg - settings.baseWeightKg);
  return base + extraKg * settings.extraPerKgRate;
}

export function getEnabledPaymentMethods(
  settings: CheckoutPaymentSettings
): PaymentMethodKey[] {
  const methods: PaymentMethodKey[] = [];
  if (settings.cod.enabled) methods.push("cod");
  if (settings.bkash.enabled && settings.bkash.accountNumber) methods.push("bkash");
  if (settings.nagad.enabled && settings.nagad.accountNumber) methods.push("nagad");
  if (settings.rocket.enabled && settings.rocket.accountNumber) methods.push("rocket");
  return methods.length > 0 ? methods : ["cod"];
}

export function computePaymentExtraCharge(
  settings: CheckoutPaymentSettings,
  method: PaymentMethodKey,
  baseAmount: number
): number {
  if (method === "cod") return 0;
  const percent = Math.max(0, settings[method].extraChargePercent);
  if (percent <= 0) return 0;
  return Math.round((baseAmount * percent) / 100);
}

export function useCheckoutSettings() {
  const [deliverySettings, setDeliverySettings] =
    useState<CheckoutDeliverySettings>(DEFAULT_DELIVERY_SETTINGS);
  const [paymentSettings, setPaymentSettings] =
    useState<CheckoutPaymentSettings>(DEFAULT_PAYMENT_SETTINGS);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [deliveryRes, paymentsRes] = await Promise.allSettled([
        fetch("/api/store/delivery", { cache: "no-store" }),
        fetch("/api/store/payments", { cache: "no-store" }),
      ]);

      if (!cancelled && deliveryRes.status === "fulfilled" && deliveryRes.value.ok) {
        try {
          const data = (await deliveryRes.value.json()) as {
            delivery?: Partial<CheckoutDeliverySettings>;
          };
          if (!cancelled && data.delivery && typeof data.delivery === "object") {
            setDeliverySettings({
              ...DEFAULT_DELIVERY_SETTINGS,
              ...data.delivery,
            });
          }
        } catch {
          // Keep default delivery settings on invalid JSON
        }
      }

      if (!cancelled && paymentsRes.status === "fulfilled" && paymentsRes.value.ok) {
        try {
          const data = (await paymentsRes.value.json()) as {
            payments?: Partial<CheckoutPaymentSettings>;
          };
          if (!cancelled && data.payments && typeof data.payments === "object") {
            setPaymentSettings({
              cod: {
                ...DEFAULT_PAYMENT_SETTINGS.cod,
                ...data.payments.cod,
              },
              bkash: {
                ...DEFAULT_PAYMENT_SETTINGS.bkash,
                ...data.payments.bkash,
              },
              nagad: {
                ...DEFAULT_PAYMENT_SETTINGS.nagad,
                ...data.payments.nagad,
              },
              rocket: {
                ...DEFAULT_PAYMENT_SETTINGS.rocket,
                ...data.payments.rocket,
              },
            });
          }
        } catch {
          // Keep default payment settings on invalid JSON
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { deliverySettings, paymentSettings };
}
