"use client";

import { useEffect, useState } from "react";
import { StickyCartBar } from "@/components/storefront/sticky-cart-bar";
import { PromoOfferPopup, type PromoPopupData } from "@/components/storefront/promo-offer-popup";

type AppearancePayload = PromoPopupData & {
  bnFont: string;
  enFont: string;
};

export function SiteAppearanceClient() {
  const [settings, setSettings] = useState<AppearancePayload | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/store/appearance", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { settings?: AppearancePayload } | null) => {
        if (!active || !json?.settings) return;
        const s = json.settings;
        setSettings(s);

        const bn = encodeURIComponent(s.bnFont).replaceAll("%20", "+");
        const en = encodeURIComponent(s.enFont).replaceAll("%20", "+");
        const href = `https://fonts.googleapis.com/css2?family=${en}:wght@400;500;600;700&family=${bn}:wght@400;500;600;700&display=swap`;
        let linkEl = document.getElementById("sy-dynamic-fonts") as HTMLLinkElement | null;
        if (!linkEl) {
          linkEl = document.createElement("link");
          linkEl.id = "sy-dynamic-fonts";
          linkEl.rel = "stylesheet";
          document.head.appendChild(linkEl);
        }
        if (linkEl.href !== href) {
          linkEl.href = href;
        }
        document.body.style.fontFamily = `"${s.enFont}", "${s.bnFont}", Arial, sans-serif`;
      })
      .catch(() => {
        // ignore fetch errors
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <StickyCartBar />
      <PromoOfferPopup data={settings} />
    </>
  );
}
