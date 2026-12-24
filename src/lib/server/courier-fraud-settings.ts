import type { Firestore } from "firebase-admin/firestore";

export type CourierProviderConfig = {
  enabled: boolean;
  apiKey: string;
  secretKey: string;
  baseUrl: string;
  storeId: string;
};

export type FraudCheckerProvider = "bdcourier" | "steadfast" | "custom";

export type FraudCheckerConfig = {
  enabled: boolean;
  provider: FraudCheckerProvider;
  apiUrl: string;
  apiKey: string;
  autoFlagHighRisk: boolean;
  minSuccessRatePercent: number;
};

export type CourierFraudSettings = {
  steadfast: CourierProviderConfig;
  pathao: CourierProviderConfig;
  redx: CourierProviderConfig;
  fraudChecker: FraudCheckerConfig;
};

export type MaskedCourierProviderConfig = {
  enabled: boolean;
  hasApiKey: boolean;
  hasSecretKey: boolean;
  baseUrl: string;
  storeId: string;
};

export type MaskedFraudCheckerConfig = {
  enabled: boolean;
  provider: FraudCheckerProvider;
  apiUrl: string;
  hasApiKey: boolean;
  autoFlagHighRisk: boolean;
  minSuccessRatePercent: number;
};

export type MaskedCourierFraudSettings = {
  steadfast: MaskedCourierProviderConfig;
  pathao: MaskedCourierProviderConfig;
  redx: MaskedCourierProviderConfig;
  fraudChecker: MaskedFraudCheckerConfig;
};

export const courierFraudDefaults: CourierFraudSettings = {
  steadfast: {
    enabled: false,
    apiKey: "",
    secretKey: "",
    baseUrl: "",
    storeId: "",
  },
  pathao: {
    enabled: false,
    apiKey: "",
    secretKey: "",
    baseUrl: "",
    storeId: "",
  },
  redx: {
    enabled: false,
    apiKey: "",
    secretKey: "",
    baseUrl: "",
    storeId: "",
  },
  fraudChecker: {
    enabled: false,
    provider: "bdcourier",
    apiUrl: "",
    apiKey: "",
    autoFlagHighRisk: false,
    minSuccessRatePercent: 50,
  },
};

const VALID_FRAUD_PROVIDERS = new Set<FraudCheckerProvider>([
  "bdcourier",
  "steadfast",
  "custom",
]);

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function isValidHttpsUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function toMaskedCourierFraudSettings(
  data: CourierFraudSettings
): MaskedCourierFraudSettings {
  return {
    steadfast: {
      enabled: data.steadfast.enabled,
      hasApiKey: data.steadfast.apiKey.length > 0,
      hasSecretKey: data.steadfast.secretKey.length > 0,
      baseUrl: data.steadfast.baseUrl,
      storeId: data.steadfast.storeId,
    },
    pathao: {
      enabled: data.pathao.enabled,
      hasApiKey: data.pathao.apiKey.length > 0,
      hasSecretKey: data.pathao.secretKey.length > 0,
      baseUrl: data.pathao.baseUrl,
      storeId: data.pathao.storeId,
    },
    redx: {
      enabled: data.redx.enabled,
      hasApiKey: data.redx.apiKey.length > 0,
      hasSecretKey: data.redx.secretKey.length > 0,
      baseUrl: data.redx.baseUrl,
      storeId: data.redx.storeId,
    },
    fraudChecker: {
      enabled: data.fraudChecker.enabled,
      provider: data.fraudChecker.provider,
      apiUrl: data.fraudChecker.apiUrl,
      hasApiKey: data.fraudChecker.apiKey.length > 0,
      autoFlagHighRisk: data.fraudChecker.autoFlagHighRisk,
      minSuccessRatePercent: data.fraudChecker.minSuccessRatePercent,
    },
  };
}

function validateCourierProvider(
  raw: unknown,
  existing: CourierProviderConfig,
  label: string
): { ok: true; data: CourierProviderConfig } | { ok: false; error: string } {
  const input =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const enabled = normalizeBoolean(input.enabled, false);
  const incomingApiKey = normalizeString(input.apiKey);
  const incomingSecretKey = normalizeString(input.secretKey);
  const baseUrl = normalizeString(input.baseUrl);
  const storeId = normalizeString(input.storeId);

  if (baseUrl && !isValidHttpsUrl(baseUrl)) {
    return {
      ok: false,
      error: `${label}: Base URL অবশ্যই https:// দিয়ে শুরু হতে হবে।`,
    };
  }

  return {
    ok: true,
    data: {
      enabled,
      apiKey: incomingApiKey || existing.apiKey,
      secretKey: incomingSecretKey || existing.secretKey,
      baseUrl,
      storeId,
    },
  };
}

export function validateCourierFraudSettings(
  input: unknown,
  existing: CourierFraudSettings = courierFraudDefaults
): { ok: true; data: CourierFraudSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      error: "সঠিক কুরিয়ার ও ফ্রড চেকার সেটিংস তথ্য পাঠান।",
    };
  }

  const raw = input as Record<string, unknown>;

  const steadfastRes = validateCourierProvider(
    raw.steadfast,
    existing.steadfast,
    "Steadfast Courier"
  );
  if (!steadfastRes.ok) return steadfastRes;

  const pathaoRes = validateCourierProvider(
    raw.pathao,
    existing.pathao,
    "Pathao Courier"
  );
  if (!pathaoRes.ok) return pathaoRes;

  const redxRes = validateCourierProvider(
    raw.redx,
    existing.redx,
    "RedX Courier"
  );
  if (!redxRes.ok) return redxRes;

  const rawFraud =
    raw.fraudChecker &&
    typeof raw.fraudChecker === "object" &&
    !Array.isArray(raw.fraudChecker)
      ? (raw.fraudChecker as Record<string, unknown>)
      : {};

  const providerRaw = normalizeString(rawFraud.provider) || "bdcourier";
  if (!VALID_FRAUD_PROVIDERS.has(providerRaw as FraudCheckerProvider)) {
    return {
      ok: false,
      error:
        "ফ্রড চেকার প্রোভাইডার সঠিক নয় (bdcourier, steadfast অথবা custom নির্বাচন করুন)।",
    };
  }
  const provider = providerRaw as FraudCheckerProvider;

  const apiUrl = normalizeString(rawFraud.apiUrl);
  if (apiUrl && !isValidHttpsUrl(apiUrl)) {
    return {
      ok: false,
      error: "ফ্রড চেকার API URL অবশ্যই https:// দিয়ে শুরু হতে হবে।",
    };
  }

  const incomingFraudKey = normalizeString(rawFraud.apiKey);
  const rawPercent =
    typeof rawFraud.minSuccessRatePercent === "number"
      ? rawFraud.minSuccessRatePercent
      : typeof rawFraud.minSuccessRatePercent === "string" &&
          rawFraud.minSuccessRatePercent.trim() !== ""
        ? Number(rawFraud.minSuccessRatePercent)
        : 50;

  if (!Number.isFinite(rawPercent) || rawPercent < 0 || rawPercent > 100) {
    return {
      ok: false,
      error: "ন্যূনতম ডেলিভারি সফলতার হার ০ থেকে ১০০ এর মধ্যে হতে হবে।",
    };
  }

  return {
    ok: true,
    data: {
      steadfast: steadfastRes.data,
      pathao: pathaoRes.data,
      redx: redxRes.data,
      fraudChecker: {
        enabled: normalizeBoolean(rawFraud.enabled, false),
        provider,
        apiUrl,
        apiKey: incomingFraudKey || existing.fraudChecker.apiKey,
        autoFlagHighRisk: normalizeBoolean(rawFraud.autoFlagHighRisk, false),
        minSuccessRatePercent: Math.round(rawPercent),
      },
    },
  };
}

export async function readCourierFraudSettings(
  db: Firestore
): Promise<CourierFraudSettings> {
  try {
    const snap = await db.collection("settings").doc("courierFraud").get();
    if (!snap.exists) return courierFraudDefaults;
    const raw = snap.data();
    const result = validateCourierFraudSettings(raw, courierFraudDefaults);
    return result.ok ? result.data : courierFraudDefaults;
  } catch {
    return courierFraudDefaults;
  }
}

export async function writeCourierFraudSettings(
  db: Firestore,
  settings: CourierFraudSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("courierFraud"),
    {
      steadfast: settings.steadfast,
      pathao: settings.pathao,
      redx: settings.redx,
      fraudChecker: settings.fraudChecker,
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "courier_fraud_settings_updated",
    targetType: "settings",
    targetId: "courierFraud",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
