import type { Firestore } from "firebase-admin/firestore";

export interface NotificationSettingsStored {
  enabled: boolean;
  botToken: string;
  chatId: string;
  notifyNewOrder: boolean;
  notifyIncompleteOrder: boolean;
  notifyNewReview: boolean;
  notifyServerError: boolean;
  updatedAt?: string;
}

export interface NotificationSettingsPublic {
  enabled: boolean;
  hasBotToken: boolean;
  maskedBotToken: string;
  chatId: string;
  notifyNewOrder: boolean;
  notifyIncompleteOrder: boolean;
  notifyNewReview: boolean;
  notifyServerError: boolean;
  updatedAt?: string;
}

const DOC_PATH = "settings/notifications";

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettingsStored = {
  enabled: false,
  botToken: "",
  chatId: "",
  notifyNewOrder: true,
  notifyIncompleteOrder: false,
  notifyNewReview: true,
  notifyServerError: true,
};

export function maskSecret(value: string): string {
  const clean = value.trim();
  if (!clean) return "";
  if (clean.length <= 8) return "••••••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

export function normalizeStoredSettings(raw: unknown): NotificationSettingsStored {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    enabled: Boolean(obj.enabled),
    botToken: typeof obj.botToken === "string" ? obj.botToken.trim() : "",
    chatId: typeof obj.chatId === "string" ? obj.chatId.trim() : "",
    notifyNewOrder:
      typeof obj.notifyNewOrder === "boolean"
        ? obj.notifyNewOrder
        : DEFAULT_NOTIFICATION_SETTINGS.notifyNewOrder,
    notifyIncompleteOrder:
      typeof obj.notifyIncompleteOrder === "boolean"
        ? obj.notifyIncompleteOrder
        : DEFAULT_NOTIFICATION_SETTINGS.notifyIncompleteOrder,
    notifyNewReview:
      typeof obj.notifyNewReview === "boolean"
        ? obj.notifyNewReview
        : DEFAULT_NOTIFICATION_SETTINGS.notifyNewReview,
    notifyServerError:
      typeof obj.notifyServerError === "boolean"
        ? obj.notifyServerError
        : DEFAULT_NOTIFICATION_SETTINGS.notifyServerError,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : undefined,
  };
}

export function toPublicNotificationSettings(
  stored: NotificationSettingsStored
): NotificationSettingsPublic {
  return {
    enabled: stored.enabled,
    hasBotToken: Boolean(stored.botToken),
    maskedBotToken: maskSecret(stored.botToken),
    chatId: stored.chatId,
    notifyNewOrder: stored.notifyNewOrder,
    notifyIncompleteOrder: stored.notifyIncompleteOrder,
    notifyNewReview: stored.notifyNewReview,
    notifyServerError: stored.notifyServerError,
    updatedAt: stored.updatedAt,
  };
}

export async function readNotificationSettings(
  db: Firestore
): Promise<NotificationSettingsStored> {
  const snap = await db.doc(DOC_PATH).get();
  if (!snap.exists) {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
  return normalizeStoredSettings(snap.data());
}

export async function saveNotificationSettings(
  db: Firestore,
  settings: NotificationSettingsStored
): Promise<NotificationSettingsStored> {
  const payload: NotificationSettingsStored = {
    ...settings,
    updatedAt: new Date().toISOString(),
  };
  await db.doc(DOC_PATH).set(payload, { merge: false });
  return payload;
}

export async function sendTelegramMessage(
  botToken: string,
  chatId: string,
  text: string
): Promise<{ ok: boolean; error?: string }> {
  const token = botToken.trim();
  const chat = chatId.trim();
  if (!token || !chat) {
    return { ok: false, error: "Bot Token এবং Chat ID প্রয়োজন।" };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text: text.slice(0, 3500),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return { ok: false, error: "Telegram API থেকে মেসেজ পাঠানো যায়নি। Token ও Chat ID যাচাই করুন।" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Telegram সার্ভারে সংযোগ করা যায়নি।" };
  }
}

export async function sendTelegramAlert(
  db: Firestore,
  event: "new_order" | "incomplete_order" | "new_review" | "server_error",
  message: string
): Promise<void> {
  try {
    const settings = await readNotificationSettings(db);
    if (!settings.enabled || !settings.botToken || !settings.chatId) return;
    if (event === "new_order" && !settings.notifyNewOrder) return;
    if (event === "incomplete_order" && !settings.notifyIncompleteOrder) return;
    if (event === "new_review" && !settings.notifyNewReview) return;
    if (event === "server_error" && !settings.notifyServerError) return;

    await sendTelegramMessage(settings.botToken, settings.chatId, message);
  } catch {
    // Non-blocking alert helper
  }
}
