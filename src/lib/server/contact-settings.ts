export type FloatingChannel = "whatsapp" | "messenger" | "imo" | "phone" | "none";

export type ContactSettings = {
  mobile: string;
  whatsapp: string;
  email: string;
  facebookPage: string;
  messenger: string;
  imo: string;
  address: string;
  websiteUrl: string;
  floatingEnabled: boolean;
  floatingChannel: FloatingChannel;
};

export const contactDefaults: ContactSettings = {
  mobile: "",
  whatsapp: "",
  email: "",
  facebookPage: "https://www.facebook.com/siyabahyasmin",
  messenger: "",
  imo: "",
  address: "",
  websiteUrl: "https://siyabah.shop",
  floatingEnabled: false,
  floatingChannel: "whatsapp",
};

const VALID_CHANNELS = new Set<FloatingChannel>(["whatsapp", "messenger", "imo", "phone", "none"]);

function cleanStr(value: unknown, maxLen: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLen) : "";
}

function cleanSafeUrl(value: unknown): string {
  const raw = cleanStr(value, 300);
  if (!raw) return "";
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

export function validateContactSettings(input: unknown): { ok: true; data: ContactSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "সঠিক যোগাযোগের তথ্য দিন।" };
  const body = input as Record<string, unknown>;
  const channelRaw = cleanStr(body.floatingChannel, 30) as FloatingChannel;
  if (!VALID_CHANNELS.has(channelRaw)) return { ok: false, error: "অবৈধ ফ্লোটিং বাবল চ্যানেল।" };

  const facebookPage = cleanSafeUrl(body.facebookPage);
  const messenger = cleanSafeUrl(body.messenger);
  const websiteUrl = cleanSafeUrl(body.websiteUrl) || "https://siyabah.shop";

  return {
    ok: true,
    data: {
      mobile: cleanStr(body.mobile, 30),
      whatsapp: cleanStr(body.whatsapp, 30),
      email: cleanStr(body.email, 120),
      facebookPage,
      messenger,
      imo: cleanStr(body.imo, 40),
      address: cleanStr(body.address, 300),
      websiteUrl,
      floatingEnabled: Boolean(body.floatingEnabled),
      floatingChannel: channelRaw,
    },
  };
}
