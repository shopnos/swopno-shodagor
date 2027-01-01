/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { getPublishedStorefrontSettings } from "@/lib/server/public-storefront-settings";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { getCatalogPricing, getCatalogStock } from "@/lib/storefront/catalog-summary";
import {
  contentDefaults,
  readContentSettings,
  type ContentSettings,
} from "@/lib/server/content-settings";
import {
  mediaDefaults,
  readMediaSettings,
  toPublicMediaSettings,
  type MediaSettings,
} from "@/lib/server/media-settings";
import {
  contactDefaults,
  validateContactSettings,
  type ContactSettings,
} from "@/lib/server/contact-settings";
import { HeaderAuthLink } from "@/components/storefront/header-auth-link";
export const dynamic = "force-dynamic";

type PopularProductItem = {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  imageUrl: string;
  price: number;
  salePrice?: number;
  discountPercent: number;
  stock: number;
};

type AutoCategoryItem = {
  name: string;
  count: number;
  imageUrl: string;
};

type ContactIconKey = "whatsapp" | "messenger" | "imo" | "facebook" | "phone";

const benefits = [
  { title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।" },
  { title: "সহজ অর্ডার", text: "মোবাইল থেকেই অল্প সময়ে অর্ডার।" },
  { title: "সারা বাংলাদেশে", text: "দেশজুড়ে ডেলিভারির সুবিধা।" },
];

type FooterContactLink = {
  label: string;
  href: string;
  external?: boolean;
  icon: ContactIconKey;
};

function formatPrice(value: number): string {
  return `৳${Number(value || 0).toLocaleString("en-US")}`;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function ContactIcon({ type }: { type: ContactIconKey }) {
  switch (type) {
    case "whatsapp":
      return (
        <svg
          className="h-4 w-4 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12.04 2a9.94 9.94 0 0 0-8.48 15.13L2 22l5-1.3A9.96 9.96 0 1 0 12.04 2Zm0 18.18a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-2.97.77.79-2.9-.2-.3A8.22 8.22 0 1 1 12.04 20.18Zm4.51-6.16c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.16.25-.64.8-.78.97-.14.16-.29.18-.53.06a6.72 6.72 0 0 1-1.98-1.22 7.42 7.42 0 0 1-1.37-1.7c-.14-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.16 1.73 2.64 4.2 3.7.59.25 1.05.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.21-.58.21-1.07.15-1.17-.06-.1-.22-.16-.47-.29Z" />
        </svg>
      );
    case "messenger":
      return (
        <svg
          className="h-4 w-4 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2C6.48 2 2 6.14 2 11.25c0 2.91 1.45 5.5 3.72 7.19V22l3.4-1.87c.91.25 1.88.39 2.88.39 5.52 0 10-4.14 10-9.27C22 6.14 17.52 2 12 2Zm1.02 12.48-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.91-2.72-5.47 5.8Z" />
        </svg>
      );
    case "imo":
      return (
        <svg
          className="h-4 w-4 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2C6.48 2 2 5.95 2 10.82c0 2.78 1.46 5.26 3.74 6.88L4.9 22l4.17-2.21c.94.24 1.92.37 2.93.37 5.52 0 10-3.95 10-8.82S17.52 2 12 2Zm-3.9 10.9H6.5V8.4h1.6v4.5Zm1.4 0V8.4h1.55l1.25 2.55L13.55 8.4h1.55v4.5h-1.45v-2.4l-1 2.02h-.7l-1-2.02v2.4H9.5Zm7.85-.38a1.95 1.95 0 0 1-1.5.62 1.95 1.95 0 0 1-1.5-.62c-.36-.4-.55-.93-.55-1.6 0-.67.19-1.2.55-1.6a1.95 1.95 0 0 1 1.5-.62c.6 0 1.1.2 1.5.62.36.4.55.93.55 1.6 0 .67-.19 1.2-.55 1.6Zm-1.5-2.6c-.45 0-.7.37-.7 1 0 .63.25 1 .7 1s.7-.37.7-1c0-.63-.25-1-.7-1Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg
          className="h-4 w-4 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
        </svg>
      );
    case "phone":
      return (
        <svg
          className="h-4 w-4 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.07 21 3 13.93 3 5a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z" />
        </svg>
      );
  }
}

async function getSafeActiveCatalog(): Promise<{
  popularProducts: PopularProductItem[];
  autoCategories: AutoCategoryItem[];
}> {
  try {
    const { db } = getAdminServices();
    const snap = await db.collection("products").where("status", "==", "active").get();

    const products: PopularProductItem[] = [];
    const categoryMap = new Map<string, AutoCategoryItem>();

    for (const doc of snap.docs) {
      const data = doc.data() as Record<string, unknown>;
      const pricing = getCatalogPricing(data);
      const stock = getCatalogStock(data);

      const rawImages = Array.isArray(data.imageUrls) ? data.imageUrls : [];
      const imageUrl =
        typeof rawImages[0] === "string" && rawImages[0].trim()
          ? rawImages[0].trim()
          : "";

      const name =
        typeof data.name === "string" && data.name.trim()
          ? data.name.trim()
          : typeof data.title === "string" && data.title.trim()
          ? data.title.trim()
          : "পণ্য";

      const slug =
        typeof data.slug === "string" && data.slug.trim()
          ? data.slug.trim()
          : doc.id;

      const categoryName =
        typeof data.categoryName === "string" && data.categoryName.trim()
          ? data.categoryName.trim()
          : typeof data.category === "string" && data.category.trim()
          ? data.category.trim()
          : "";

      products.push({
        id: doc.id,
        slug,
        name: decodeHtmlEntities(name),
        categoryName,
        imageUrl,
        price: pricing.regularPrice,
        salePrice: pricing.salePrice,
        discountPercent: pricing.discountPercent,
        stock,
      });

      if (categoryName) {
        const existing = categoryMap.get(categoryName);
        if (existing) {
          existing.count += 1;
          if (!existing.imageUrl && imageUrl) {
            existing.imageUrl = imageUrl;
          }
        } else {
          categoryMap.set(categoryName, {
            name: categoryName,
            count: 1,
            imageUrl,
          });
        }
      }
    }

    return {
      popularProducts: products.slice(0, 8),
      autoCategories: Array.from(categoryMap.values()).slice(0, 8),
    };
  } catch {
    return {
      popularProducts: [],
      autoCategories: [],
    };
  }
}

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
      href: `https://wa.me/${whatsappDigits.startsWith("88") ? whatsappDigits : "88" + whatsappDigits}`,
      external: true,
      icon: "whatsapp",
    });
  }

  if (contact.messenger && isSafeHref(contact.messenger)) {
    links.push({
      label: "Messenger",
      href: contact.messenger,
      external: true,
      icon: "messenger",
    });
  }

  const mobile = contact.mobile.trim();
  if (mobile && normalizeDigits(mobile)) {
    links.push({
      label: `ফোন: ${mobile}`,
      href: `tel:${mobile}`,
      external: false,
      icon: "phone",
    });
  }

  const imoDigits = normalizeDigits(contact.imo);
  if (imoDigits) {
    links.push({
      label: "IMO",
      href: `https://imo.im/${imoDigits}`,
      external: true,
      icon: "imo",
    });
  }

  if (contact.facebookPage && isSafeHref(contact.facebookPage)) {
    links.push({
      label: "Facebook",
      href: contact.facebookPage,
      external: true,
      icon: "facebook",
    });
  }

  if (links.length === 0 && contactDefaults.facebookPage) {
    links.push({
      label: "Facebook",
      href: contactDefaults.facebookPage,
      external: true,
      icon: "facebook",
    });
  }

  return links;
}

export default async function HomePage() {
  const [settings, content, media, contact, catalog] = await Promise.all([
    getPublishedStorefrontSettings(),
    getSafeContentSettings(),
    getSafeMediaSettings(),
    getSafeContactSettings(),
    getSafeActiveCatalog(),
  ]);

  const { popularProducts, autoCategories } = catalog;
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
  const featuredHeading = content.featuredHeading || "জনপ্রিয় পণ্যসমূহ";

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

      <header className="site-header site-header-luxury">
        <div className="site-header-top">
          <Link className="brand" href="/" aria-label={storeName + " হোম"}>
            {settings.compactLogoUrl && <img className="brand-mark sy-flex-logo" src={settings.compactLogoUrl} alt="" />}
            <span><strong>{storeName}</strong>{settings.tagline && <small>{settings.tagline}</small>}</span>
          </Link>
          <nav className="desktop-nav" aria-label="প্রধান নেভিগেশন">
            <Link href="/">হোম</Link><a href="#categories">ক্যাটাগরি</a><Link href="/about">আমাদের সম্পর্কে</Link><Link href="/contact">যোগাযোগ</Link>
          </nav>
          <div className="header-actions-group">
            <Link className="header-pill" href="/cart">কার্ট</Link>
            <Link className="header-pill" href="/order-tracking"><span className="sm:hidden">ট্র্যাক</span><span className="hidden sm:inline">অর্ডার ট্র্যাক</span></Link>
            <HeaderAuthLink />
            <Link className="header-action hidden sm:inline-flex" href="/shop">শপিং <span>↗</span></Link>
          </div>
        </div>
        <form action="/shop" method="get" className="home-search-form" role="search" aria-label="পণ্য খুঁজুন">
          <input
            type="search"
            name="q"
            className="home-search-input"
            placeholder="পণ্য খুঁজুন... (যেমন: শাড়ি, জ্যাকেট, হুডি)"
            maxLength={100}
          />
          <button type="submit" className="home-search-btn" aria-label="খুঁজুন">
            খুঁজুন
          </button>
        </form>
      </header>

      <section className="hero py-6 sm:py-10">
        <div className="hero-copy">
          {settings.tagline && <span className="eyebrow"><i /> {settings.tagline}</span>}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl leading-tight">{heroHeading}</h1>
          {heroSubheading && <p>{heroSubheading}</p>}
          <div className="hero-actions">
            {isExternalHref(heroCtaHref) ? (
              <a className="primary-button hero-compact-btn whitespace-nowrap" href={heroCtaHref} target="_blank" rel="noreferrer">
                {heroCtaLabel} <span>→</span>
              </a>
            ) : (
              <Link className="primary-button hero-compact-btn whitespace-nowrap" href={heroCtaHref}>
                {heroCtaLabel} <span>→</span>
              </Link>
            )}
            <a className="text-link hero-compact-btn whitespace-nowrap" href="#about">আরও জানুন</a>
          </div>
          <div className="hero-note"><span className="note-icon">✓</span><span><b>ক্যাশ অন ডেলিভারি</b><small>অগ্রিম পেমেন্ট ছাড়াই অর্ডার</small></span></div>
        </div>
        <div className={heroBannerImage ? "hero-art has-banner" : "hero-art no-banner"} aria-label={storeName + " ব্র্যান্ড"}>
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

      <section className="benefits benefits-compact" id="about">
        {benefits.map((item, index) => (
          <article
            className="benefit"
            key={item.title}
          >
            <span className="benefit-number">0{index + 1}</span>
            <div>
              <h2>{item.title}</h2>
              <p className="benefit-desc">{item.text}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="categories-section home-catalog-section" id="categories">
        <div className="section-heading home-compact-heading">
          <div><h2>{categoriesHeading}</h2></div>
          <Link className="text-link home-see-all" href="/shop">সব দেখুন →</Link>
        </div>
        {autoCategories.length > 0 ? (
          <div className="category-swatch-strip" aria-label="ক্যাটাগরি">
            {autoCategories.map((cat) => (
              <Link
                className="category-swatch"
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                key={cat.name}
              >
                <span className="category-swatch-img-wrap">
                  {cat.imageUrl ? (
                    <img className="category-swatch-img" src={cat.imageUrl} alt={cat.name} />
                  ) : (
                    <span className="category-swatch-fallback">◈</span>
                  )}
                </span>
                <span className="category-swatch-name">{cat.name}</span>
                <small className="category-swatch-count">{cat.count}টি</small>
              </Link>
            ))}
          </div>
        ) : (
          <p className="coming-note">
            <Link href="/shop">সব ক্যাটাগরি ও পণ্য দেখুন →</Link>
          </p>
        )}

        <div className="section-heading home-compact-heading home-products-heading">
          <div><h2>{featuredHeading}</h2></div>
          <Link className="text-link home-see-all" href="/shop">সব পণ্য দেখুন →</Link>
        </div>

        {popularProducts.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {popularProducts.map((product) => {
              const hasSale =
                typeof product.salePrice === "number" &&
                product.salePrice > 0 &&
                product.salePrice < product.price;
              const currentPrice = hasSale ? (product.salePrice as number) : product.price;
              const inStock = product.stock > 0;
              return (
                <article key={product.id} className="home-product-card">
                  <Link href={`/products/${product.slug}`} className="home-product-media">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="home-product-img"
                      />
                    ) : (
                      <div className="home-product-noimg">ছবি নেই</div>
                    )}
                    {product.discountPercent > 0 && (
                      <span className="home-product-badge">-{product.discountPercent}%</span>
                    )}
                  </Link>
                  <div className="home-product-body">
                    <Link href={`/products/${product.slug}`} className="home-product-title">
                      {product.name}
                    </Link>
                    <div className="home-product-prices">
                      <span className="home-product-price">{formatPrice(currentPrice)}</span>
                      {hasSale && (
                        <span className="home-product-regular">{formatPrice(product.price)}</span>
                      )}
                    </div>
                    <div className="home-product-stock">
                      {inStock ? `স্টকে আছে: ${product.stock}` : "স্টক শেষ"}
                    </div>
                    <Link href={`/products/${product.slug}`} className="home-product-btn">
                      বিস্তারিত ও অর্ডার
                    </Link>
                  </div>
                </article>

              );
            })}
          </div>
        )}

        <p className="coming-note"><Link href="/shop">সব পণ্য দেখুন</Link> · <Link href="/cart">শপিং কার্ট</Link> · <Link href="/order-tracking">অর্ডার ট্র্যাক করুন</Link></p>
      </section>

      <footer id="contact" className="luxury-footer">
        <div className="luxury-footer-grid">
          <div className="luxury-footer-brand">
            <Link className="brand footer-brand" href="/">
              {settings.compactLogoUrl && <img className="brand-mark sy-flex-logo" src={settings.compactLogoUrl} alt="" />}
              <span><strong>{storeName}</strong>{settings.tagline && <small>{settings.tagline}</small>}</span>
            </Link>
            {footerTagline && <p className="luxury-footer-desc">{footerTagline}</p>}
            {returnPolicySummary && <p className="luxury-footer-desc">{returnPolicySummary}</p>}
          </div>

          <div className="luxury-footer-col">
            <h3 className="luxury-footer-title">প্রয়োজনীয় লিংক</h3>
            <nav className="luxury-footer-links" aria-label="তথ্য ও নীতিমালা">
              <Link href="/shop">সব পণ্য</Link>
              <Link href="/cart">শপিং কার্ট</Link>
              <Link href="/order-tracking">অর্ডার ট্র্যাক</Link>
              <Link href="/account">আমার অ্যাকাউন্ট</Link>
              <Link href="/about">আমাদের সম্পর্কে</Link>
              <Link href="/contact">যোগাযোগ</Link>
              <Link href="/return-policy">রিটার্ন পলিসি</Link>
              <Link href="/privacy-policy">প্রাইভেসি পলিসি</Link>
              <Link href="/terms">শর্তাবলী</Link>
            </nav>
          </div>

          <div className="luxury-footer-col">
            <h3 className="luxury-footer-title">যোগাযোগ করুন</h3>
            <div className="luxury-contact-pills">
              {contactLinks.map((item) =>
                item.external ? (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="luxury-contact-pill"
                  >
                    <ContactIcon type={item.icon} />
                    <span>{item.label}</span>
                  </a>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    className="luxury-contact-pill"
                  >
                    <ContactIcon type={item.icon} />
                    <span>{item.label}</span>
                  </a>
                )
              )}
            </div>
          </div>
        </div>

        <div className="luxury-footer-bottom">
          <span>{footerCopyright}</span>
          <span>{footerAddress}</span>
          {footerHours && <span>{footerHours}</span>}
        </div>
      </footer>
    </main>
  );
}
