import type { Firestore } from "firebase-admin/firestore";

export type PaymentAccountType = "personal" | "merchant" | "agent";
export type MfsMethodKey = "bkash" | "nagad" | "rocket";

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

export type PaymentSettings = {
  cod: CodPaymentSettings;
  bkash: MfsPaymentSettings;
  nagad: MfsPaymentSettings;
  rocket: MfsPaymentSettings;
};

export const paymentDefaults: PaymentSettings = {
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

const VALID_ACCOUNT_TYPES = new Set<PaymentAccountType>([
  "personal",
  "merchant",
  "agent",
]);

const MFS_LABELS: Record<MfsMethodKey, string> = {
  bkash: "বিকাশ",
  nagad: "নগদ",
  rocket: "রকেট",
};

const BD_MOBILE_REGEX = /^01[3-9]\d{8}$/;
const ROCKET_NUMBER_REGEX = /^01[3-9]\d{8,9}$/;
const MERCHANT_NUMBER_REGEX = /^\d{10,12}$/;

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeText(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function sanitizeNumber(value: string): string {
  return value.replace(/[\s-]/g, "");
}

function isValidMfsNumber(
  method: MfsMethodKey,
  accountType: PaymentAccountType,
  rawNumber: string
): boolean {
  const cleaned = sanitizeNumber(rawNumber);
  if (BD_MOBILE_REGEX.test(cleaned)) return true;
  if (method === "rocket" && ROCKET_NUMBER_REGEX.test(cleaned)) return true;
  if (accountType === "merchant" && MERCHANT_NUMBER_REGEX.test(cleaned)) return true;
  return false;
}

export function validatePaymentSettings(
  input: unknown
): { ok: true; data: PaymentSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক পেমেন্ট সেটিংস তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;
  const rawCod =
    raw.cod && typeof raw.cod === "object" && !Array.isArray(raw.cod)
      ? (raw.cod as Record<string, unknown>)
      : {};

  const cod: CodPaymentSettings = {
    enabled: rawCod.enabled === undefined ? paymentDefaults.cod.enabled : Boolean(rawCod.enabled),
    label: normalizeText(rawCod.label, paymentDefaults.cod.label) || paymentDefaults.cod.label,
    instructions: normalizeText(rawCod.instructions, paymentDefaults.cod.instructions),
  };

  if (cod.label.length > 100) {
    return { ok: false, error: "COD নাম ১০০ অক্ষরের মধ্যে হতে হবে।" };
  }
  if (cod.instructions.length > 500) {
    return { ok: false, error: "COD নির্দেশনা ৫০০ অক্ষরের মধ্যে হতে হবে।" };
  }

  const validateMfs = (
    key: MfsMethodKey
  ): { ok: true; data: MfsPaymentSettings } | { ok: false; error: string } => {
    const label = MFS_LABELS[key];
    const methodRaw =
      raw[key] && typeof raw[key] === "object" && !Array.isArray(raw[key])
        ? (raw[key] as Record<string, unknown>)
        : {};

    const enabled = Boolean(methodRaw.enabled);
    const accountTypeRaw = normalizeText(methodRaw.accountType, "personal");
    if (!VALID_ACCOUNT_TYPES.has(accountTypeRaw as PaymentAccountType)) {
      return { ok: false, error: `${label}-এর অ্যাকাউন্টের ধরন সঠিক নয়।` };
    }
    const accountType = accountTypeRaw as PaymentAccountType;

    const accountNumber = sanitizeNumber(normalizeText(methodRaw.accountNumber, ""));
    const accountName = normalizeText(methodRaw.accountName, "");
    const instructions = normalizeText(methodRaw.instructions, "");
    const requireTrxId =
      methodRaw.requireTrxId === undefined ? true : Boolean(methodRaw.requireTrxId);

    const extraChargePercent = toFiniteNumber(
      methodRaw.extraChargePercent === undefined ? 0 : methodRaw.extraChargePercent
    );
    if (
      extraChargePercent === null ||
      extraChargePercent < 0 ||
      extraChargePercent > 20
    ) {
      return {
        ok: false,
        error: `${label}-এর অতিরিক্ত চার্জ ০% থেকে ২০%-এর মধ্যে হতে হবে।`,
      };
    }

    if (enabled) {
      if (!accountNumber) {
        return {
          ok: false,
          error: `${label} চালু রাখতে বৈধ অ্যাকাউন্ট নম্বর দিন।`,
        };
      }
      if (!isValidMfsNumber(key, accountType, accountNumber)) {
        return {
          ok: false,
          error: `${label}-এর অ্যাকাউন্ট নম্বর সঠিক নয়। বৈধ বাংলাদেশি মোবাইল নম্বর (যেমন 017XXXXXXXX) বা মার্চেন্ট/রকেট নম্বর দিন।`,
        };
      }
    }

    if (accountName.length > 100) {
      return { ok: false, error: `${label}-এর অ্যাকাউন্টের নাম ১০০ অক্ষরের মধ্যে হতে হবে।` };
    }
    if (instructions.length > 500) {
      return { ok: false, error: `${label}-এর নির্দেশনা ৫০০ অক্ষরের মধ্যে হতে হবে।` };
    }

    return {
      ok: true,
      data: {
        enabled,
        accountType,
        accountNumber,
        accountName,
        instructions,
        requireTrxId,
        extraChargePercent: Math.round(extraChargePercent * 100) / 100,
      },
    };
  };

  const bkash = validateMfs("bkash");
  if (!bkash.ok) return bkash;
  const nagad = validateMfs("nagad");
  if (!nagad.ok) return nagad;
  const rocket = validateMfs("rocket");
  if (!rocket.ok) return rocket;

  return {
    ok: true,
    data: {
      cod,
      bkash: bkash.data,
      nagad: nagad.data,
      rocket: rocket.data,
    },
  };
}

function mergePaymentSettings(raw: unknown): PaymentSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return paymentDefaults;
  }
  const source = raw as Record<string, unknown>;
  const pickObj = (key: keyof PaymentSettings): Record<string, unknown> =>
    source[key] && typeof source[key] === "object" && !Array.isArray(source[key])
      ? (source[key] as Record<string, unknown>)
      : {};

  return {
    cod: { ...paymentDefaults.cod, ...pickObj("cod") },
    bkash: { ...paymentDefaults.bkash, ...pickObj("bkash") },
    nagad: { ...paymentDefaults.nagad, ...pickObj("nagad") },
    rocket: { ...paymentDefaults.rocket, ...pickObj("rocket") },
  };
}

export async function readPaymentSettings(db: Firestore): Promise<PaymentSettings> {
  try {
    const snap = await db.collection("settings").doc("payments").get();
    if (!snap.exists) return paymentDefaults;
    const merged = mergePaymentSettings(snap.data());
    const result = validatePaymentSettings(merged);
    return result.ok ? result.data : paymentDefaults;
  } catch {
    return paymentDefaults;
  }
}

export async function writePaymentSettings(
  db: Firestore,
  settings: PaymentSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("payments"),
    {
      ...settings,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "payment_settings_updated",
    targetType: "settings",
    targetId: "payments",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
