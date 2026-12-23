import type { Firestore } from "firebase-admin/firestore";

export type SystemSettings = {
  invoicePrefix: string;
  orderNumberPadding: number;
  invoiceFooterNote: string;
  showVatLine: boolean;
  vatPercent: number;
  smsEnabled: boolean;
  smsSenderId: string;
  smsOrderConfirmedTemplate: string;
  smsOrderShippedTemplate: string;
  lowStockThreshold: number;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  backupReminderEnabled: boolean;
  backupFrequencyDays: number;
  currencyCode: string;
  timezone: string;
};

export const systemDefaults: SystemSettings = {
  invoicePrefix: "SY-",
  orderNumberPadding: 5,
  invoiceFooterNote: "আমাদের সাথে কেনাকাটার জন্য ধন্যবাদ।",
  showVatLine: false,
  vatPercent: 0,
  smsEnabled: false,
  smsSenderId: "",
  smsOrderConfirmedTemplate:
    "আপনার অর্ডার #{orderNumber} নিশ্চিত হয়েছে। মোট মূল্য: ৳{total}। ধন্যবাদ - সিয়াবাহ ইয়াসমিন।",
  smsOrderShippedTemplate:
    "আপনার অর্ডার #{orderNumber} ডেলিভারির জন্য পাঠানো হয়েছে। শীঘ্রই পৌঁছে যাবে।",
  lowStockThreshold: 5,
  maintenanceMode: false,
  maintenanceMessage: "সাময়িক রক্ষণাবেক্ষণের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
  backupReminderEnabled: true,
  backupFrequencyDays: 7,
  currencyCode: "BDT",
  timezone: "Asia/Dhaka",
};

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function normalizeNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return NaN;
}

export function validateSystemSettings(
  input: unknown
): { ok: true; data: SystemSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক সিস্টেম সেটিংস তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;

  const invoicePrefix = normalizeString(raw.invoicePrefix);
  if (!invoicePrefix || invoicePrefix.length > 16 || !/^[A-Za-z0-9_-]+$/.test(invoicePrefix)) {
    return {
      ok: false,
      error: "ইনভয়েস প্রিফিক্স ১–১৬ অক্ষরের মধ্যে এবং শুধু ইংরেজি অক্ষর, সংখ্যা, - বা _ হতে পারবে।",
    };
  }

  const orderNumberPadding = normalizeNumber(raw.orderNumberPadding);
  if (!Number.isInteger(orderNumberPadding) || orderNumberPadding < 3 || orderNumberPadding > 8) {
    return {
      ok: false,
      error: "অর্ডার নম্বর প্যাডিং ৩ থেকে ৮ এর মধ্যে পূর্ণসংখ্যা হতে হবে।",
    };
  }

  const invoiceFooterNote = normalizeString(raw.invoiceFooterNote);
  if (invoiceFooterNote.length > 300) {
    return {
      ok: false,
      error: "ইনভয়েস ফুটার নোট সর্বোচ্চ ৩০০ অক্ষরের মধ্যে হতে হবে।",
    };
  }

  const showVatLine = normalizeBoolean(raw.showVatLine, systemDefaults.showVatLine);
  const vatPercent = normalizeNumber(raw.vatPercent);
  if (!Number.isFinite(vatPercent) || vatPercent < 0 || vatPercent > 30) {
    return {
      ok: false,
      error: "ভ্যাট হার ০ থেকে ৩০% এর মধ্যে হতে হবে।",
    };
  }

  const smsEnabled = normalizeBoolean(raw.smsEnabled, systemDefaults.smsEnabled);
  const smsSenderId = normalizeString(raw.smsSenderId);
  if (smsSenderId.length > 20 || (smsSenderId && !/^[A-Za-z0-9._-]+$/.test(smsSenderId))) {
    return {
      ok: false,
      error: "SMS Sender ID সর্বোচ্চ ২০ অক্ষরের এবং শুধু ইংরেজি অক্ষর, সংখ্যা, ., - বা _ হতে পারবে।",
    };
  }

  const smsOrderConfirmedTemplate = normalizeString(raw.smsOrderConfirmedTemplate);
  if (smsOrderConfirmedTemplate.length > 320) {
    return {
      ok: false,
      error: "অর্ডার নিশ্চিত SMS টেমপ্লেট সর্বোচ্চ ৩২০ অক্ষরের মধ্যে হতে হবে।",
    };
  }

  const smsOrderShippedTemplate = normalizeString(raw.smsOrderShippedTemplate);
  if (smsOrderShippedTemplate.length > 320) {
    return {
      ok: false,
      error: "অর্ডার শিপড SMS টেমপ্লেট সর্বোচ্চ ৩২০ অক্ষরের মধ্যে হতে হবে।",
    };
  }

  const lowStockThreshold = normalizeNumber(raw.lowStockThreshold);
  if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 1000) {
    return {
      ok: false,
      error: "লো-স্টক থ্রেশহোল্ড ০ থেকে ১০০০ এর মধ্যে পূর্ণসংখ্যা হতে হবে।",
    };
  }

  const maintenanceMode = normalizeBoolean(raw.maintenanceMode, systemDefaults.maintenanceMode);
  const maintenanceMessage = normalizeString(raw.maintenanceMessage);
  if (maintenanceMessage.length > 300) {
    return {
      ok: false,
      error: "মেইনটেন্যান্স বার্তা সর্বোচ্চ ৩০০ অক্ষরের মধ্যে হতে হবে।",
    };
  }

  const backupReminderEnabled = normalizeBoolean(
    raw.backupReminderEnabled,
    systemDefaults.backupReminderEnabled
  );
  const backupFrequencyDays = normalizeNumber(raw.backupFrequencyDays);
  if (!Number.isInteger(backupFrequencyDays) || backupFrequencyDays < 1 || backupFrequencyDays > 90) {
    return {
      ok: false,
      error: "ব্যাকআপ ফ্রিকোয়েন্সি ১ থেকে ৯০ দিনের মধ্যে পূর্ণসংখ্যা হতে হবে।",
    };
  }

  const currencyCode = normalizeString(raw.currencyCode) || systemDefaults.currencyCode;
  if (currencyCode.length > 10 || !/^[A-Z]+$/.test(currencyCode)) {
    return {
      ok: false,
      error: "কারেন্সি কোড বড় হাতের ইংরেজি অক্ষরে (যেমন BDT) হতে হবে।",
    };
  }

  const timezone = normalizeString(raw.timezone) || systemDefaults.timezone;
  if (timezone.length > 64) {
    return {
      ok: false,
      error: "টাইমজোন সর্বোচ্চ ৬৪ অক্ষরের মধ্যে হতে হবে।",
    };
  }

  return {
    ok: true,
    data: {
      invoicePrefix,
      orderNumberPadding,
      invoiceFooterNote,
      showVatLine,
      vatPercent: Math.round(vatPercent * 100) / 100,
      smsEnabled,
      smsSenderId,
      smsOrderConfirmedTemplate,
      smsOrderShippedTemplate,
      lowStockThreshold,
      maintenanceMode,
      maintenanceMessage,
      backupReminderEnabled,
      backupFrequencyDays,
      currencyCode,
      timezone,
    },
  };
}

function mergeSystemSettings(raw: unknown): SystemSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return systemDefaults;
  }
  const r = raw as Partial<SystemSettings>;
  return {
    ...systemDefaults,
    ...(typeof r.invoicePrefix === "string" ? { invoicePrefix: r.invoicePrefix } : {}),
    ...(typeof r.orderNumberPadding === "number"
      ? { orderNumberPadding: r.orderNumberPadding }
      : {}),
    ...(typeof r.invoiceFooterNote === "string" ? { invoiceFooterNote: r.invoiceFooterNote } : {}),
    ...(typeof r.showVatLine === "boolean" ? { showVatLine: r.showVatLine } : {}),
    ...(typeof r.vatPercent === "number" ? { vatPercent: r.vatPercent } : {}),
    ...(typeof r.smsEnabled === "boolean" ? { smsEnabled: r.smsEnabled } : {}),
    ...(typeof r.smsSenderId === "string" ? { smsSenderId: r.smsSenderId } : {}),
    ...(typeof r.smsOrderConfirmedTemplate === "string"
      ? { smsOrderConfirmedTemplate: r.smsOrderConfirmedTemplate }
      : {}),
    ...(typeof r.smsOrderShippedTemplate === "string"
      ? { smsOrderShippedTemplate: r.smsOrderShippedTemplate }
      : {}),
    ...(typeof r.lowStockThreshold === "number" ? { lowStockThreshold: r.lowStockThreshold } : {}),
    ...(typeof r.maintenanceMode === "boolean" ? { maintenanceMode: r.maintenanceMode } : {}),
    ...(typeof r.maintenanceMessage === "string"
      ? { maintenanceMessage: r.maintenanceMessage }
      : {}),
    ...(typeof r.backupReminderEnabled === "boolean"
      ? { backupReminderEnabled: r.backupReminderEnabled }
      : {}),
    ...(typeof r.backupFrequencyDays === "number"
      ? { backupFrequencyDays: r.backupFrequencyDays }
      : {}),
    ...(typeof r.currencyCode === "string" ? { currencyCode: r.currencyCode } : {}),
    ...(typeof r.timezone === "string" ? { timezone: r.timezone } : {}),
  };
}

export async function readSystemSettings(db: Firestore): Promise<SystemSettings> {
  try {
    const snap = await db.collection("settings").doc("system").get();
    if (!snap.exists) return systemDefaults;
    const merged = mergeSystemSettings(snap.data());
    const result = validateSystemSettings(merged);
    return result.ok ? result.data : systemDefaults;
  } catch {
    return systemDefaults;
  }
}

export async function writeSystemSettings(
  db: Firestore,
  settings: SystemSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("system"),
    {
      ...settings,
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "system_settings_updated",
    targetType: "settings",
    targetId: "system",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
