/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { getPublishedStorefrontSettings } from "@/lib/server/public-storefront-settings";

export const dynamic = "force-dynamic";

const categories = [
  { name: "নারী", detail: "পোশাক ও প্রয়োজনীয় সামগ্রী", icon: "✿" },
  { name: "পুরুষ", detail: "ফ্যাশন ও লাইফস্টাইল", icon: "◈" },
  { name: "শিশু", detail: "শিশুদের পোশাক ও পণ্য", icon: "♡" },
  { name: "ঘরের বাজার", detail: "ঘর ও দৈনন্দিন ব্যবহার", icon: "⌂" },
];

const benefits = [
  { title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।" },
  { title: "সহজ অর্ডার", text: "মোবাইল থেকেই অল্প সময়ে অর্ডার।" },
  { title: "সারা বাংলাদেশে", text: "দেশজুড়ে ডেলিভারির সুবিধা।" },
];

export default async function HomePage() {
  const settings = await getPublishedStorefrontSettings();
  const storeName = settings.storeNameBn || settings.storeNameEn || "Siyabah Yasmin";
  return (
    <main className="home-main">
      {(settings.storeNameBn || settings.storeNameEn || settings.tagline) && <div className="announcement">{storeName}{settings.tagline ? " · " + settings.tagline : ""}</div>}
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
          <h1>{storeName}</h1>
          {settings.description && <p>{settings.description}</p> }
          <div className="hero-actions">
            <Link className="primary-button" href="/shop">এখনই কেনাকাটা করুন <span>→</span></Link>
            <a className="text-link" href="#about">আরও জানুন</a>
          </div>
          <div className="hero-note"><span className="note-icon">✓</span><span><b>ক্যাশ অন ডেলিভারি</b><small>অগ্রিম পেমেন্ট ছাড়াই অর্ডার</small></span></div>
        </div>
        <div className="hero-art" aria-label={storeName + " ব্র্যান্ড"}>{settings.mainLogoUrl && <img src={settings.mainLogoUrl} alt={storeName} className="hero-logo" /> }
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          
          <div className="art-card card-front"><span className="art-spark">✳</span><strong>{storeName}</strong>{settings.tagline && <><span className="art-line" /><small>{settings.tagline}</small></>}</div>
          <span className="floating-dot dot-one">✦</span><span className="floating-dot dot-two">✿</span>
        </div>
      </section>

      <section className="benefits" id="about">
        {benefits.map((item, index) => <article className="benefit" key={item.title}><span className="benefit-number">0{index + 1}</span><div><h2>{item.title}</h2><p>{item.text}</p></div></article>)}
      </section>

      <section className="categories-section" id="categories">
        <div className="section-heading"><div><span className="eyebrow">আপনার পছন্দের বিভাগ</span><h2>ক্যাটাগরি অনুযায়ী <em>কিনুন</em></h2></div><span className="section-side-note">পছন্দের পণ্য খুঁজে নিন</span></div>
        <div className="category-grid">
          {categories.map((category, index) => <Link className={`category-card category-${index + 1}`} href="/shop" key={category.name}><span className="category-icon">{category.icon}</span><span className="category-info"><strong>{category.name}</strong><small>{category.detail}</small></span><span className="category-arrow">↗</span></Link>)}
        </div>
        <p className="coming-note"><Link href="/shop">সব পণ্য দেখুন</Link> · <Link href="/cart">শপিং কার্ট</Link> · <Link href="/order-tracking">অর্ডার ট্র্যাক করুন</Link></p>
      </section>

      <footer id="contact"><div><Link className="brand footer-brand" href="/">{settings.compactLogoUrl && <img className="brand-mark" src={settings.compactLogoUrl} alt="" />}<span><strong>{storeName}</strong>{settings.tagline && <small>{settings.tagline}</small>}</span></Link>{settings.footerDescription && <p>{settings.footerDescription}</p>}</div><div className="footer-right"><span>{settings.copyrightText || "© " + new Date().getFullYear() + " " + storeName}</span><span>বাংলাদেশ</span><Link href="/order-tracking">অর্ডার ট্র্যাক</Link><Link href="/account">আমার অ্যাকাউন্ট</Link><a href="https://www.facebook.com/siyabahyasmin" target="_blank" rel="noreferrer">Facebook</a></div></footer>
    </main>
  );
}
