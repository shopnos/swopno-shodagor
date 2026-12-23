"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import type { PublicMarketingSettings } from "@/lib/server/marketing-settings";

const META_PIXEL_ID_REGEX = /^\d{12,16}$/;
const GTM_CONTAINER_ID_REGEX = /^GTM-[A-Z0-9]+$/;
const GA4_MEASUREMENT_ID_REGEX = /^G-[A-Z0-9]+$/;
const TIKTOK_PIXEL_ID_REGEX = /^[A-Za-z0-9_-]{6,40}$/;
const GOOGLE_ADS_CONVERSION_ID_REGEX = /^AW-\d+$/;

const GTM_SCRIPT_URL = ["https:", "", "www.googletagmanager.com", "gtm.js"].join("/");
const GTAG_SCRIPT_URL = ["https:", "", "www.googletagmanager.com", "gtag", "js"].join("/");
const META_SCRIPT_URL = ["https:", "", "connect.facebook.net", "en_US", "fbevents.js"].join("/");
const TIKTOK_SCRIPT_URL = ["https:", "", "analytics.tiktok.com", "i18n", "pixel", "events.js"].join("/");

export function MarketingScripts({
  config,
}: {
  config: PublicMarketingSettings;
}) {
  const pathname = usePathname() ?? "";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return null;
  }

  const metaPixelId =
    config.metaPixelEnabled && META_PIXEL_ID_REGEX.test(config.metaPixelId.trim())
      ? config.metaPixelId.trim()
      : "";

  const gtmRaw = config.gtmContainerId.trim().toUpperCase();
  const gtmId =
    config.gtmEnabled && GTM_CONTAINER_ID_REGEX.test(gtmRaw) ? gtmRaw : "";

  const ga4Raw = config.ga4MeasurementId.trim().toUpperCase();
  const ga4Id =
    config.ga4Enabled && GA4_MEASUREMENT_ID_REGEX.test(ga4Raw) ? ga4Raw : "";

  const tiktokRaw = config.tiktokPixelId.trim();
  const tiktokId =
    config.tiktokPixelEnabled && TIKTOK_PIXEL_ID_REGEX.test(tiktokRaw)
      ? tiktokRaw
      : "";

  const googleAdsRaw = config.googleAdsConversionId.trim().toUpperCase();
  const googleAdsId =
    config.googleAdsEnabled && GOOGLE_ADS_CONVERSION_ID_REGEX.test(googleAdsRaw)
      ? googleAdsRaw
      : "";

  const primaryGtagId = ga4Id || googleAdsId;

  return (
    <>
      {gtmId ? (
        <Script
          id="gtm-base"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=${JSON.stringify(GTM_SCRIPT_URL)}+'?id='+encodeURIComponent(i)+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtmId)});`,
          }}
        />
      ) : null}

      {primaryGtagId ? (
        <>
          <Script
            id="gtag-js"
            strategy="afterInteractive"
            src={`${GTAG_SCRIPT_URL}?id=${encodeURIComponent(primaryGtagId)}`}
          />
          <Script
            id="gtag-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: [
                "window.dataLayer = window.dataLayer || [];",
                "function gtag(){dataLayer.push(arguments);}",
                "gtag('js', new Date());",
                ga4Id ? `gtag('config', ${JSON.stringify(ga4Id)});` : "",
                googleAdsId ? `gtag('config', ${JSON.stringify(googleAdsId)});` : "",
              ]
                .filter(Boolean)
                .join("\n"),
            }}
          />
        </>
      ) : null}

      {metaPixelId ? (
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',${JSON.stringify(META_SCRIPT_URL)});fbq('init',${JSON.stringify(metaPixelId)});fbq('track','PageView');`,
          }}
        />
      ) : null}

      {tiktokId ? (
        <Script
          id="tiktok-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i=${JSON.stringify(TIKTOK_SCRIPT_URL)};ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+encodeURIComponent(e)+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(${JSON.stringify(tiktokId)});ttq.page();}(window,document,'ttq');`,
          }}
        />
      ) : null}
    </>
  );
}
