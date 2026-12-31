"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type FloatingConfig = {
  mobile: string;
  whatsapp: string;
  messenger: string;
  imo: string;
  floatingEnabled: boolean;
  floatingChannel: "whatsapp" | "messenger" | "imo" | "phone" | "none";
};

function digitsOnly(value: string): string {
  return value.replace(/[^\d]/g, "");
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 fill-current" aria-hidden="true">
      <path d="M16.004 3.2c-7.07 0-12.804 5.734-12.804 12.804 0 2.256.59 4.46 1.71 6.402L3.2 28.8l6.544-1.716a12.74 12.74 0 0 0 6.26 1.624h.006c7.068 0 12.8-5.734 12.8-12.804 0-3.42-1.332-6.634-3.75-9.052A12.72 12.72 0 0 0 16.004 3.2zm0 23.344h-.004a10.56 10.56 0 0 1-5.384-1.474l-.386-.23-3.884 1.018 1.036-3.784-.252-.4a10.564 10.564 0 0 1-1.622-5.67c0-5.842 4.754-10.596 10.598-10.596 2.83 0 5.49 1.102 7.49 3.104a10.525 10.525 0 0 1 3.104 7.494c0 5.842-4.754 10.538-10.696 10.538zm5.81-7.92c-.318-.16-1.884-.93-2.176-1.036-.292-.106-.504-.16-.716.16-.212.318-.822 1.036-1.008 1.248-.186.212-.372.24-.69.08-.318-.16-1.344-.496-2.56-1.58-.946-.844-1.586-1.886-1.772-2.204-.186-.318-.02-.49.14-.648.144-.144.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.054-.398-.026-.558-.08-.16-.716-1.726-.982-2.364-.258-.62-.52-.536-.716-.546-.186-.008-.398-.01-.61-.01-.212 0-.558.08-.85.398-.292.318-1.114 1.088-1.114 2.654 0 1.566 1.14 3.08 1.3 3.292.16.212 2.244 3.428 5.438 4.806.76.328 1.352.524 1.814.67.762.242 1.456.208 2.004.126.612-.092 1.884-.77 2.15-1.514.266-.744.266-1.38.186-1.514-.08-.132-.292-.212-.61-.372z" />
    </svg>
  );
}

function MessengerIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 fill-current" aria-hidden="true">
      <path d="M16 3C8.82 3 3 8.39 3 15.04c0 3.79 1.89 7.17 4.85 9.38V29l4.43-2.43c1.18.33 2.43.5 3.72.5 7.18 0 13-5.39 13-12.03S23.18 3 16 3zm1.29 16.2-3.31-3.53-6.46 3.53 7.11-7.54 3.39 3.53 6.38-3.53-7.11 7.54z" />
    </svg>
  );
}

function ImoIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="currentColor" opacity="0.18" />
      <text x="16" y="20.5" textAnchor="middle" fill="currentColor" fontSize="11.5" fontWeight="900" fontFamily="system-ui, -apple-system, sans-serif">imo</text>
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
      <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z" />
    </svg>
  );
}

function buildHref(cfg: FloatingConfig): { href: string; label: string; bg: string; icon: React.ReactNode } | null {
  if (!cfg.floatingEnabled || cfg.floatingChannel === "none") return null;
  if (cfg.floatingChannel === "whatsapp") {
    const digits = digitsOnly(cfg.whatsapp || cfg.mobile);
    if (!digits) return null;
    const normalized = digits.startsWith("88") ? digits : `88${digits}`;
    return { href: `https://wa.me/${normalized}`, label: "WhatsApp-এ যোগাযোগ করুন", bg: "bg-[#25D366] hover:bg-[#1ebe5d]", icon: <WhatsAppIcon /> };
  }
  if (cfg.floatingChannel === "messenger" && cfg.messenger) {
    return { href: cfg.messenger, label: "Messenger-এ মেসেজ দিন", bg: "bg-[#0084FF] hover:bg-[#0073e6]", icon: <MessengerIcon /> };
  }
  if (cfg.floatingChannel === "phone") {
    const phone = cfg.mobile.trim();
    if (!phone) return null;
    return { href: `tel:${phone}`, label: "কল করুন", bg: "bg-[var(--green)] hover:bg-[var(--green2)]", icon: <PhoneIcon /> };
  }
  if (cfg.floatingChannel === "imo" && cfg.imo) {
    const digits = digitsOnly(cfg.imo);
    if (!digits) return null;
    return { href: `tel:${digits}`, label: "IMO-তে যোগাযোগ করুন", bg: "bg-[#0099E5] hover:bg-[#0083c5]", icon: <ImoIcon /> };
  }
  return null;
}

export function FloatingContactBubble() {
  const pathname = usePathname();
  const [config, setConfig] = useState<FloatingConfig | null>(null);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;
    let active = true;
    fetch("/api/store/contact", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.contact) setConfig(data.contact);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [pathname]);

  if (!config || pathname?.startsWith("/admin")) return null;
  const link = buildHref(config);
  if (!link) return null;

  return (
    <a
      href={link.href}
      target={config.floatingChannel === "phone" || config.floatingChannel === "imo" ? undefined : "_blank"}
      rel={config.floatingChannel === "phone" || config.floatingChannel === "imo" ? undefined : "noopener noreferrer"}
      aria-label={link.label}
      title={link.label}
      className={`fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl transition hover:scale-105 ${link.bg}`}
    >
      {link.icon}
    </a>
  );
}
