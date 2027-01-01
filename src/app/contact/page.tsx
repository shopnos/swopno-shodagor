import type { Metadata } from "next";
import Link from "next/link";
import { getAdminServices } from "@/lib/server/firebase-admin";
import {
  contactDefaults,
  validateContactSettings,
  type ContactSettings,
} from "@/lib/server/contact-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "যোগাযোগ",
  description: "সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এর সাথে WhatsApp, Messenger, ফোন, IMO ও Facebook-এ যোগাযোগ করুন।",
};

async function getSafeContactSettings(): Promise<ContactSettings> {
  try {
    const { db } = getAdminServices();
    const snap = await db.doc("settings/contact").get();
    if (!snap.exists) return contactDefaults;
    const raw = snap.data() ?? {};
    const parsed = validateContactSettings({
      ...contactDefaults,
      ...raw,
      floatingChannel: raw.floatingChannel ?? contactDefaults.floatingChannel,
    });
    return parsed.ok ? parsed.data : contactDefaults;
  } catch {
    return contactDefaults;
  }
}

function toPhoneDigits(value: string): string {
  return value.replace(/[^0-9+]/g, "");
}

function toWhatsAppUrl(value: string): string {
  const raw = value.trim();
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  const digits = raw.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

function toImoUrl(value: string): string {
  const raw = value.trim();
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  const digits = raw.replace(/\D/g, "");
  return digits ? `tel:${digits}` : "";
}

export default async function ContactPage() {
  const contact = await getSafeContactSettings();
  const whatsappUrl = toWhatsAppUrl(contact.whatsapp);
  const phoneHref = contact.mobile ? `tel:${toPhoneDigits(contact.mobile)}` : "";
  const imoHref = toImoUrl(contact.imo);

  const items = [
    whatsappUrl ? { label: "WhatsApp", value: contact.whatsapp, href: whatsappUrl, external: true } : null,
    contact.messenger ? { label: "Messenger", value: "মেসেঞ্জারে চ্যাট করুন", href: contact.messenger, external: true } : null,
    phoneHref ? { label: "ফোন", value: contact.mobile, href: phoneHref, external: false } : null,
    imoHref ? { label: "IMO", value: contact.imo, href: imoHref, external: false } : null,
    contact.facebookPage ? { label: "Facebook", value: "ফেসবুক পেজ দেখুন", href: contact.facebookPage, external: true } : null,
  ].filter((item): item is { label: string; value: string; href: string; external: boolean } => Boolean(item));

  return (
    <main className="policy-page min-h-screen px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link href="/" className="policy-link inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
            ← হোমে ফিরে যান
          </Link>
          <span style={{ backgroundColor: "var(--green2, #0d5c40)", color: "var(--cream, #fbf7ef)" }} className="rounded-full px-3 py-1 text-xs font-medium">
            সিয়াবাহ ইয়াসমিন
          </span>
        </div>

        <article className="policy-card p-6 shadow-sm sm:p-10">
          <h1 className="policy-heading text-2xl font-bold tracking-tight sm:text-3xl">
            যোগাযোগ
          </h1>
          <div style={{ backgroundColor: "var(--gold, #c9a227)" }} className="mt-3 mb-6 h-1 w-16 rounded-full" />

          <p className="policy-muted mb-6 text-sm leading-7 sm:text-base">
            অর্ডার, পণ্য সম্পর্কে তথ্য বা যেকোনো সহায়তার জন্য নিচের যেকোনো মাধ্যমে সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এর সাথে যোগাযোগ করুন।
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noopener noreferrer" : undefined}
                className="policy-item-card flex flex-col rounded-xl p-4 transition hover:opacity-90"
              >
                <span className="policy-link text-sm font-semibold">
                  {item.label}
                </span>
                <span className="policy-heading mt-1 break-all text-base font-bold">
                  {item.value}
                </span>
              </a>
            ))}
          </div>

          {(contact.email || contact.address) ? (
            <div style={{ borderColor: "rgba(128, 128, 128, 0.25)" }} className="policy-muted mt-6 space-y-2 border-t pt-5 text-sm">
              {contact.email ? (
                <p>
                  <strong className="policy-link">ইমেইল:</strong>{" "}
                  <a href={`mailto:${contact.email}`} className="policy-link underline">{contact.email}</a>
                </p>
              ) : null}
              {contact.address ? (
                <p>
                  <strong className="policy-link">ঠিকানা:</strong> {contact.address}
                </p>
              ) : null}
            </div>
          ) : null}
        </article>

        <nav className="policy-muted mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm" aria-label="Policy links">
          <Link href="/about" className="policy-link underline-offset-4 hover:underline">আমাদের সম্পর্কে</Link>
          <Link href="/return-policy" className="policy-link underline-offset-4 hover:underline">রিটার্ন পলিসি</Link>
          <Link href="/privacy-policy" className="policy-link underline-offset-4 hover:underline">প্রাইভেসি পলিসি</Link>
          <Link href="/terms" className="policy-link underline-offset-4 hover:underline">শর্তাবলী</Link>
        </nav>
      </div>
    </main>
  );
}
