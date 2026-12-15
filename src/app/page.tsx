import Image from "next/image";
import Link from "next/link";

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

export default function HomePage() {
  return (
    <main className="home-main">
      <div className="announcement">Siyabah Yasmin-এ স্বাগতম · কেনাকাটা হোক সহজ ও স্বাচ্ছন্দ্যময়</div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Siyabah Yasmin হোম">
          <Image className="brand-mark" src="/siyabah-logo.webp" alt="Siyabah Yasmin" width={48} height={48} unoptimized />
          <span><strong>Siyabah Yasmin</strong><small>আপনার অনলাইন শপ</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="প্রধান নেভিগেশন">
          <Link href="/">হোম</Link><a href="#categories">ক্যাটাগরি</a><a href="#about">আমাদের সম্পর্কে</a><a href="#contact">যোগাযোগ</a>
        </nav>
        <Link className="header-action" href="/shop">শপিং শুরু করুন <span>↗</span></Link>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><i /> আপনার পছন্দ, আমাদের অগ্রাধিকার</span>
          <h1>প্রতিদিনের কেনাকাটায়<br /><em>বিশ্বাসের ঠিকানা</em></h1>
          <p>পছন্দের পণ্য খুঁজে নিন সহজেই। ঘরে বসে অর্ডার করুন, পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।</p>
          <div className="hero-actions">
            <Link className="primary-button" href="/shop">এখনই কেনাকাটা করুন <span>→</span></Link>
            <a className="text-link" href="#about">আরও জানুন</a>
          </div>
          <div className="hero-note"><span className="note-icon">✓</span><span><b>ক্যাশ অন ডেলিভারি</b><small>অগ্রিম পেমেন্ট ছাড়াই অর্ডার</small></span></div>
        </div>
        <div className="hero-art" aria-label="Siyabah Yasmin ব্র্যান্ড লোগো"><Image src="/siyabah-logo.webp" alt="Siyabah Yasmin official logo" className="hero-logo" width={320} height={320} priority unoptimized />
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-card card-back"><span>পছন্দের সবকিছু</span><b>এক জায়গায়</b></div>
          <div className="art-card card-front"><span className="art-spark">✳</span><small>SHOP • LOVE • REPEAT</small><strong>Siyabah<br />Yasmin</strong><span className="art-line" /><small>কেনাকাটা হোক আনন্দের</small></div>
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

      <footer id="contact"><div><Link className="brand footer-brand" href="/"><img className="brand-mark" src="/siyabah-logo.webp" alt="Siyabah Yasmin" /><span><strong>Siyabah Yasmin</strong><small>আপনার অনলাইন শপ</small></span></Link><p>বিশ্বাস ও যত্নের সঙ্গে আপনার অনলাইন কেনাকাটা।</p></div><div className="footer-right"><span>© {new Date().getFullYear()} Siyabah Yasmin</span><span>বাংলাদেশ</span><Link href="/order-tracking">অর্ডার ট্র্যাক</Link><Link href="/account">আমার অ্যাকাউন্ট</Link><a href="https://www.facebook.com/siyabahyasmin" target="_blank" rel="noreferrer">Facebook</a></div></footer>
    </main>
  );
}
