/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { getPublishedStorefrontSettings } from "@/lib/server/public-storefront-settings";
import { getAdminServices } from "@/lib/server/firebase-admin";
import {
  contentDefaults,
  readContentSettings,
  type ContentSettings,
} from "@/lib/server/content-settings";
import {
  mediaDefaults,
  readMediaSettings,
  toPublicMediaSettings,
  type CategoryMediaItem,
  type MediaSettings,
} from "@/lib/server/media-settings";
import {
  contactDefaults,
  validateContactSettings,
  type ContactSettings,
} from "@/lib/server/contact-settings";

export const dynamic = "force-dynamic";

const categories = [
  { name: "নারী", slug: "women", detail: "পোশাক ও প্রয়োজনীয় সামগ্রী", icon: "✿" },
  { name: "পুরুষ", slug: "men", detail: "ফ্যাশন ও লাইফস্টাইল", icon: "◈" },
  { name: "শিশু", slug: "kids", detail: "শিশুদের পোশাক ও পণ্য", icon: "♡" },
  { name: "ঘরের বাজার", slug: "home", detail: "ঘর ও দৈনন্দিন ব্যবহার", icon: "⌂" },
];

const benefits = [
  { title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।" },
  { title: "সহজ অর্ডার", text: "মোবাইল থেকেই অল্প সময়ে অর্ডার।" },
  { title: "সারা বাংলাদেশে", text: "দেশজুড়ে ডেলিভারির সুবিধা।" },
];

type FooterContactLink = {
  label: string;
  href: string;
  external?: boolean;
};

async function getSafeContentSettings(): Promise<ContentSettings> {
  try {
    const { db } = getAdminServices();
    return await readContentSettings(db);
  } catch {
    return contentDefaults;
  }
}

async function getSafeMediaSettings(): Promise<MediaSettings> {
  try {
    const { db } = getAdminServices();
    const raw = await readMediaSettings(db);
    return toPublicMediaSettings(raw);
  } catch {
    return toPublicMediaSettings(mediaDefaults);
  }
}

async function getSafeContactSettings(): Promise<ContactSettings> {
  try {
    const { db } = getAdminServices();
    const snap = await db.collection("settings").doc("contact").get();
    if (!snap.exists) return contactDefaults;
    const raw = snap.data();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return contactDefaults;
    }
    const merged = { ...contactDefaults, ...(raw as Partial<ContactSettings>) };
    const result = validateContactSettings(merged);
    return result.ok ? result.data : contactDefaults;
  } catch {
    return contactDefaults;
  }
}

function isSafeHref(href: string): boolean {
  if (!href) return false;
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  if (href.startsWith("https://") || href.startsWith("http://")) {
    try {
      const parsed = new URL(href);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }
  return false;
}

function isExternalHref(href: string): boolean {
  return href.startsWith("https://") || href.startsWith("http://");
}

function normalizeDigits(value: string): string {
  return value.replace(/[^\d]/g, "");
}

function buildContactLinks(contact: ContactSettings): FooterContactLink[] {
  const links: FooterContactLink[] = [];

  const whatsappDigits = normalizeDigits(contact.whatsapp);
  if (whatsappDigits) {
    links.push({
      label: "WhatsApp",
      href: `https://wa.me/${whatsappDigits}`,
      external: true,
    });
  }

  if (contact.messenger && isSafeHref(contact.messenger)) {
    links.push({
      label: "Messenger",
      href: contact.messenger,
      external: true,
    });
  }

  const mobile = contact.mobile.trim();
  if (mobile && normalizeDigits(mobile)) {
    links.push({
      label: `ফোন: ${mobile}`,
      href: `tel:${mobile}`,
      external: false,
    });
  }

  const imoDigits = normalizeDigits(contact.imo);
  if (imoDigits) {
    links.push({
      label: "IMO",
      href: `https://imo.im/${imoDigits}`,
      external: true,
    });
  }

  if (contact.facebookPage && isSafeHref(contact.facebookPage)) {
    links.push({
      label: "Facebook",
      href: contact.facebookPage,
      external: true,
    });
  }

  if (links.length === 0 && contactDefaults.facebookPage) {
    links.push({
      label: "Facebook",
      href: contactDefaults.facebookPage,
      external: true,
    });
  }

  return links;
}

function findCategoryMedia(
  categoryMedia: CategoryMediaItem[],
  slug: string,
  name: string
): CategoryMediaItem | undefined {
  const targetSlug = slug.trim().toLowerCase();
  const targetName = name.trim().toLowerCase();
  return categoryMedia.find(
    (item) =>
      item.enabled &&
      Boolean(item.thumbnailUrl) &&
      (item.slug.trim().toLowerCase() === targetSlug ||
        item.name.trim().toLowerCase() === targetName)
  );
}

export default async function HomePage() {
  const [settings, content, media, contact] = await Promise.all([
    getPublishedStorefrontSettings(),
    getSafeContentSettings(),
    getSafeMediaSettings(),
    getSafeContactSettings(),
  ]);

  const storeName = settings.storeNameBn || settings.storeNameEn || "Siyabah Yasmin";

  const announcementText =
    content.announcementText ||
    (settings.tagline ? `${storeName} · ${settings.tagline}` : storeName);
  const showAnnouncement = Boolean(content.announcementEnabled && announcementText);
  const announcementHref = isSafeHref(content.announcementHref) ? content.announcementHref : "";

  const activeHeroBanner = media.heroBanners.find(
    (item) => item.enabled && Boolean(item.imageUrl || item.mobileImageUrl)
  );
  const heroHeading = activeHeroBanner?.title || content.heroHeading || storeName;
  const heroSubheading =
    activeHeroBanner?.subtitle || content.heroSubheading || settings.description;
  const heroCtaLabel = activeHeroBanner?.ctaLabel || "এখনই কেনাকাটা করুন";
  const heroCtaHref =
    activeHeroBanner?.ctaHref && isSafeHref(activeHeroBanner.ctaHref)
      ? activeHeroBanner.ctaHref
      : "/shop";
  const heroBannerImage = activeHeroBanner?.imageUrl || activeHeroBanner?.mobileImageUrl || "";

  const showPromoBanner = Boolean(media.promoBanner.enabled && media.promoBanner.imageUrl);
  const promoHref = isSafeHref(media.promoBanner.linkHref) ? media.promoBanner.linkHref : "";

  const categoriesHeading = content.categoriesHeading || "ক্যাটাগরি অনুযায়ী কিনুন";
  const featuredHeading = content.featuredHeading || "";

  const footerTagline = content.footerTagline || settings.footerDescription;
  const footerCopyright =
    content.footerCopyright ||
    settings.copyrightText ||
    `© ${new Date().getFullYear()} ${storeName}`;
  const footerAddress = content.footerAddress || "বাংলাদেশ";
  const footerHours = content.footerHours || "";
  const returnPolicySummary = content.returnPolicySummary || "";
  const contactLinks = buildContactLinks(contact);

  return (
    <main className="home-main">
      {showAnnouncement && (
        <div className="announcement">
          {announcementHref ? (
            isExternalHref(announcementHref) ? (
              <a href={announcementHref} target="_blank" rel="noreferrer">
                {announcementText}
              </a>
            ) : (
              <Link href={announcementHref}>{announcementText}</Link>
            )
          ) : (
            announcementText
          )}
        </div>
      )}

      <header className="site-header">
        <Link className="brand" href="/" aria-label={storeName + " হোম"}>
          {settings.compactLogoUrl && <img className="brand-mark" src={settings.compactLogoUrl} alt="" />}
          <span><strong>{storeName}</strong>{settings.tagline && <small>{settings.tagline}</small>}</span>
        </Link>
        <nav className="desktop-nav" aria-label="প্রধান নেভিগেশন">
          <Link href="/">হোম</Link><a href="#categories">ক্যাটাগরি</a><a href="#about">আমাদের সম্পর্কে</a><a href="#contact">যোগাযোগ</a>
        </nav>
        <Link className="header-action" href="/shop">শপিং শুরু করুন <span>↗</span></Link>
      </header>

      <section className="hero">
        <div className="hero-copy">
          {settings.tagline && <span className="eyebrow"><i /> {settings.tagline}</span>}
          <h1>{heroHeading}</h1>
          {heroSubheading && <p>{heroSubheading}</p>}
          <div className="hero-actions">
            {isExternalHref(heroCtaHref) ? (
              <a className="primary-button" href={heroCtaHref} target="_blank" rel="noreferrer">
                {heroCtaLabel} <span>→</span>
              </a>
            ) : (
              <Link className="primary-button" href={heroCtaHref}>
                {heroCtaLabel} <span>→</span>
              </Link>
            )}
            <a className="text-link" href="#about">আরও জানুন</a>
          </div>
          <div className="hero-note"><span className="note-icon">✓</span><span><b>ক্যাশ অন ডেলিভারি</b><small>অগ্রিম পেমেন্ট ছাড়াই অর্ডার</small></span></div>
        </div>
        <div className="hero-art" aria-label={storeName + " ব্র্যান্ড"}>
          {heroBannerImage ? (
            <img
              src={heroBannerImage}
              alt={activeHeroBanner?.title || storeName}
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "24px", position: "relative", zIndex: 2 }}
            />
          ) : (
            <>
              {settings.mainLogoUrl && <img src={settings.mainLogoUrl} alt={storeName} className="hero-logo" />}
              <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
              <div className="art-card card-front"><span className="art-spark">✳</span><strong>{storeName}</strong>{settings.tagline && <><span className="art-line" /><small>{settings.tagline}</small></>}</div>
              <span className="floating-dot dot-one">✦</span><span className="floating-dot dot-two">✿</span>
            </>
          )}
        </div>
      </section>

      {showPromoBanner && (
        <section className="categories-section" aria-label={media.promoBanner.title || "প্রোমো ব্যানার"}>
          {promoHref ? (
            isExternalHref(promoHref) ? (
              <a href={promoHref} target="_blank" rel="noreferrer" style={{ display: "block" }}>
                <img
                  src={media.promoBanner.imageUrl}
                  alt={media.promoBanner.title || "প্রোমো ব্যানার"}
                  style={{ width: "100%", maxHeight: "320px", objectFit: "cover", borderRadius: "18px", display: "block" }}
                />
              </a>
            ) : (
              <Link href={promoHref} style={{ display: "block" }}>
                <img
                  src={media.promoBanner.imageUrl}
                  alt={media.promoBanner.title || "প্রোমো ব্যানার"}
                  style={{ width: "100%", maxHeight: "320px", objectFit: "cover", borderRadius: "18px", display: "block" }}
                />
              </Link>
            )
          ) : (
            <img
              src={media.promoBanner.imageUrl}
              alt={media.promoBanner.title || "প্রোমো ব্যানার"}
              style={{ width: "100%", maxHeight: "320px", objectFit: "cover", borderRadius: "18px", display: "block" }}
            />
          )}
        </section>
      )}

      <section className="benefits" id="about">
        {benefits.map((item, index) => <article className="benefit" key={item.title}><span className="benefit-number">0{index + 1}</span><div><h2>{item.title}</h2><p>{item.text}</p></div></article>)}
      </section>

      <section className="categories-section" id="categories">
        <div className="section-heading"><div><span className="eyebrow">আপনার পছন্দের বিভাগ</span><h2>{categoriesHeading}</h2></div><span className="section-side-note">পছন্দের পণ্য খুঁজে নিন</span></div>
        <div className="category-grid">
          {categories.map((category, index) => {
            const matchedMedia = findCategoryMedia(media.categoryMedia, category.slug, category.name);
            return (
              <Link className={`category-card category-${index + 1}`} href="/shop" key={category.name}>
                {matchedMedia?.thumbnailUrl ? (
                  <img
                    className="category-icon"
                    src={matchedMedia.thumbnailUrl}
                    alt={category.name}
                    style={{ objectFit: "cover", borderRadius: "12px" }}
                  />
                ) : (
                  <span className="category-icon">{category.icon}</span>
                )}
                <span className="category-info"><strong>{category.name}</strong><small>{category.detail}</small></span>
                <span className="category-arrow">↗</span>
              </Link>
            );
          })}
        </div>
        {featuredHeading && (
          <div className="section-heading" style={{ marginTop: "2rem" }}>
            <div><h2>{featuredHeading}</h2></div>
            <Link className="text-link" href="/shop">সব পণ্য দেখুন →</Link>
          </div>
        )}
        <p className="coming-note"><Link href="/shop">সব পণ্য দেখুন</Link> · <Link href="/cart">শপিং কার্ট</Link> · <Link href="/order-tracking">অর্ডার ট্র্যাক করুন</Link></p>
      </section>

      <footer id="contact">
        <div>
          <Link className="brand footer-brand" href="/">
            {settings.compactLogoUrl && <img className="brand-mark" src={settings.compactLogoUrl} alt="" />}
            <span><strong>{storeName}</strong>{settings.tagline && <small>{settings.tagline}</small>}</span>
          </Link>
          {footerTagline && <p>{footerTagline}</p>}
          {returnPolicySummary && <p>{returnPolicySummary}</p>}
        </div>
        <div className="footer-right">
          <span>{footerCopyright}</span>
          <span>{footerAddress}</span>
          {footerHours && <span>{footerHours}</span>}
          <Link href="/order-tracking">অর্ডার ট্র্যাক</Link>
          <Link href="/account">আমার অ্যাকাউন্ট</Link>
          {contactLinks.map((item) =>
            item.external ? (
              <a key={item.label} href={item.href} target="_blank" rel="noreferrer">
                {item.label}
              </a>
            ) : (
              <a key={item.label} href={item.href}>
                {item.label}
              </a>
            )
          )}
        </div>
      </footer>
    </main>
  );
}
