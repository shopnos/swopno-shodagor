"use client";

import Link from "next/link";
import { HeaderAuthLink } from "@/components/storefront/header-auth-link";
import { useCheckoutSettings } from "@/components/storefront/use-checkout-settings";

const STORE_PHONE = "01313112216";

export function StoreHeader() {
  const settings = useCheckoutSettings() as unknown as Record<string, unknown>;
  const storeName =
    (typeof settings.storeNameBn === "string" && settings.storeNameBn) ||
    (typeof settings.storeNameEn === "string" && settings.storeNameEn) ||
    "Siyabah Yasmin";
  const logoUrl =
    (typeof settings.compactLogoUrl === "string" && settings.compactLogoUrl) ||
    (typeof settings.logoUrl === "string" && settings.logoUrl) ||
    "";

  return (
    <header className="site-header site-header-luxury">
      <div className="site-header-top">
        <Link className="brand" href="/" aria-label={storeName + " হোম"}>
          {logoUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img className="brand-mark sy-flex-logo" src={logoUrl} alt="" />
          )}
          <span>
            <strong>{storeName}</strong>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="প্রধান নেভিগেশন">
          <Link href="/">হোম</Link>
          <Link href="/shop">সব পণ্য</Link>
          <Link href="/about">আমাদের সম্পর্কে</Link>
          <Link href="/contact">যোগাযোগ</Link>
        </nav>
        <div className="header-actions-group">
          <Link className="header-pill" href="/cart">
            কার্ট
          </Link>
          <Link className="header-pill" href="/order-tracking">
            <span className="sm:hidden">ট্র্যাক</span>
            <span className="hidden sm:inline">অর্ডার ট্র্যাক</span>
          </Link>
          <HeaderAuthLink />
          <Link className="header-action hidden sm:inline-flex" href="/shop">
            শপিং <span>↗</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function StoreFooter() {
  const settings = useCheckoutSettings() as unknown as Record<string, unknown>;
  const storeName =
    (typeof settings.storeNameBn === "string" && settings.storeNameBn) ||
    (typeof settings.storeNameEn === "string" && settings.storeNameEn) ||
    "Siyabah Yasmin";
  const logoUrl =
    (typeof settings.compactLogoUrl === "string" && settings.compactLogoUrl) ||
    (typeof settings.logoUrl === "string" && settings.logoUrl) ||
    "";

  return (
    <footer className="luxury-footer mt-10">
      <div className="luxury-footer-grid">
        <div className="luxury-footer-brand">
          <Link className="brand footer-brand" href="/">
            {logoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img className="brand-mark sy-flex-logo" src={logoUrl} alt="" />
            )}
            <span>
              <strong>{storeName}</strong>
            </span>
          </Link>
          <p className="luxury-footer-desc">
            ক্যাশ অন ডেলিভারি · দ্রুত হোম ডেলিভারি · ৩ দিনে সহজ রিটার্ন।
          </p>
        </div>
        <div>
          <h3 className="luxury-footer-heading">প্রয়োজনীয় লিংক</h3>
          <nav className="luxury-footer-links" aria-label="ফুটার লিংক">
            <Link href="/shop">সব পণ্য</Link>
            <Link href="/cart">কার্ট</Link>
            <Link href="/order-tracking">অর্ডার ট্র্যাক</Link>
            <Link href="/account">আমার অ্যাকাউন্ট</Link>
            <Link href="/about">আমাদের সম্পর্কে</Link>
            <Link href="/contact">যোগাযোগ</Link>
            <Link href="/return-policy">রিটার্ন নীতি</Link>
            <Link href="/privacy-policy">প্রাইভেসি পলিসি</Link>
            <Link href="/terms">শর্তাবলি</Link>
          </nav>
        </div>
        <div>
          <h3 className="luxury-footer-heading">যোগাযোগ করুন</h3>
          <div className="luxury-footer-contact-pills">
            <a className="luxury-contact-pill" href={`tel:${STORE_PHONE}`}>
              📞 {STORE_PHONE}
            </a>
            <a
              className="luxury-contact-pill"
              href="https://wa.me/8801313112216"
              target="_blank"
              rel="noopener noreferrer"
            >
              💬 WhatsApp
            </a>
          </div>
          <p className="luxury-footer-desc mt-3">
            প্রতিদিন সকাল ৯টা – রাত ১০টা · ঢাকা, বাংলাদেশ
          </p>
        </div>
      </div>
      <div className="luxury-footer-bottom">
        <span>© ২০২৬ {storeName}। সর্বস্বত্ব সংরক্ষিত।</span>
      </div>
    </footer>
  );
}
