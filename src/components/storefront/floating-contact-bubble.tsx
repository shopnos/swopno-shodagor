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

function buildHref(cfg: FloatingConfig): { href: string; label: string; badge: string; bg: string } | null {
  if (!cfg.floatingEnabled || cfg.floatingChannel === "none") return null;
  if (cfg.floatingChannel === "whatsapp") {
    const digits = digitsOnly(cfg.whatsapp || cfg.mobile);
    if (!digits) return null;
    const normalized = digits.startsWith("88") ? digits : `88${digits}`;
    return { href: `https://wa.me/${normalized}`, label: "WhatsApp-এ যোগাযোগ করুন", badge: "WA", bg: "bg-[#16a34a] hover:bg-[#15803d]" };
  }
  if (cfg.floatingChannel === "messenger" && cfg.messenger) {
    return { href: cfg.messenger, label: "Messenger-এ মেসেজ দিন", badge: "Msg", bg: "bg-[#2563eb] hover:bg-[#1d4ed8]" };
  }
  if (cfg.floatingChannel === "phone") {
    const phone = cfg.mobile.trim();
    if (!phone) return null;
    return { href: `tel:${phone}`, label: "কল করুন", badge: "কল", bg: "bg-[var(--green)] hover:bg-[var(--green2)]" };
  }
  if (cfg.floatingChannel === "imo" && cfg.imo) {
    const digits = digitsOnly(cfg.imo);
    if (!digits) return null;
    return { href: `tel:${digits}`, label: "IMO-তে যোগাযোগ করুন", badge: "IMO", bg: "bg-[#0891b2] hover:bg-[#0e7490]" };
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
      className={`fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-lg transition hover:scale-105 ${link.bg}`}
    >
      {link.badge}
    </a>
  );
}
