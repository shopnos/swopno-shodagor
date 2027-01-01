"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Product, ProductColor } from "@/types/catalog";
import { getAvailableColorSizeStock } from "@/lib/catalog/validation";
import { Button } from "@/components/ui/button";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { ProductReviews } from "@/components/storefront/product-reviews";

type Props = {
  product: Product;
  onProceedToCheckout: (selection: { productId: string; colorId?: string; sizeId?: string; quantity: number }) => void;
  onAddToCart: (selection: { productId: string; colorId?: string; sizeId?: string; quantity: number }) => void;
};

function cleanProductText(value?: string): string {
  if (!value) return "";
  return value
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/─{4,}/g, "────────")
    .replace(/[ \t]*\n[ \t]*(\n[ \t]*)+/g, "\n")
    .trim();
}

function youtubeEmbed(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    let id = "";
    if (parsed.hostname === "youtu.be") id = parsed.pathname.slice(1);
    else if (parsed.hostname.endsWith("youtube.com")) id = parsed.searchParams.get("v") || parsed.pathname.split("/").filter(Boolean).at(-1) || "";
    return /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch { return null; }
}

export function ProductDetailsPage({ product, onProceedToCheckout, onAddToCart }: Props) {
  // Legacy product documents have no productType; treat them as variable during migration.
  const productType = product.productType ?? "variable";
  const colors = productType === "variable" ? (product.colors ?? []) : [];
  const [colorId, setColorId] = useState(colors[0]?.id ?? "");
  const activeColor = colors.find((color) => color.id === colorId) ?? colors[0];
  const [sizeId, setSizeId] = useState(activeColor?.sizes[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [zoomState, setZoomState] = useState<{ x: number; y: number; active: boolean }>({ x: 50, y: 50, active: false });
  const [copied, setCopied] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/store/products")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list: Product[] = Array.isArray(data)
          ? data
          : Array.isArray(data.products)
            ? data.products
            : Array.isArray(data.items)
              ? data.items
              : [];
        const others = list.filter((item) => item && item.id !== product.id);
        const currentCategory = product.categoryName?.trim().toLowerCase();
        const sameCategory = currentCategory
          ? others.filter((item) => item.categoryName?.trim().toLowerCase() === currentCategory)
          : [];
        const otherCategories = currentCategory
          ? others.filter((item) => item.categoryName?.trim().toLowerCase() !== currentCategory)
          : others;
        setRelatedProducts([...sameCategory, ...otherCategories].slice(0, 4));
      })
      .catch(() => {
        if (active) setRelatedProducts([]);
      });
    return () => {
      active = false;
    };
  }, [product.id, product.categoryName]);

  const selectedSize = activeColor?.sizes.find((size) => size.id === sizeId);
  const availableStock = productType === "simple"
    ? Math.max(0, (product.stockQuantity ?? 0) - (product.reservedQuantity ?? 0))
    : selectedSize && activeColor ? getAvailableColorSizeStock(activeColor, selectedSize) : 0;
  const unitPrice = productType === "simple"
    ? (product.salePrice ?? product.price ?? 0)
    : selectedSize && activeColor ? (selectedSize.salePrice ?? activeColor.salePrice ?? selectedSize.price ?? activeColor.price ?? 0) : 0;
  const regularPrice = productType === "simple"
    ? (product.price ?? unitPrice)
    : selectedSize && activeColor ? (selectedSize.price ?? activeColor.price ?? unitPrice) : unitPrice;
  const discountPercent = regularPrice > unitPrice && regularPrice > 0
    ? Math.round(((regularPrice - unitPrice) / regularPrice) * 100)
    : 0;
  const rawImages = productType === "variable" && activeColor?.imageUrls.length ? activeColor.imageUrls : product.imageUrls;
  const gallery = rawImages.length ? rawImages : ["/placeholder-product.png"];
  const embedUrl = youtubeEmbed(product.videoUrl);
  const hostedVideo = Boolean(product.videoUrl && /\.(mp4|webm|mov)(?:$|[?#])/i.test(product.videoUrl));
  const hasVideo = Boolean(embedUrl || hostedVideo);
  const canBuy = product.status === "active" && availableStock > 0 && (productType === "simple" || Boolean(selectedSize?.isActive));
  const categoryName = cleanProductText(product.categoryName);
  const categoryHref = categoryName ? `/shop?category=${encodeURIComponent(categoryName)}` : "/shop";
  const whatsappMessage = `আসসালামু আলাইকুম, আমি "${cleanProductText(product.name)}" (৳${unitPrice.toLocaleString("bn-BD")}) অর্ডার করতে চাই।`;
  const whatsappHref = ["https:/", "wa.me", "8801313112216"].join("/") + "?text=" + encodeURIComponent(whatsappMessage);

  function chooseColor(color: ProductColor) {
    setColorId(color.id);
    setSizeId(color.sizes.find((size) => size.isActive && getAvailableColorSizeStock(color, size) > 0)?.id ?? color.sizes[0]?.id ?? "");
    setQuantity(1);
    setImageIndex(0);
  }
  function buyNow() {
    if (!canBuy) return;
    setQuantity(1);
    setSheetOpen(true);
  }
  function addToCart() {
    if (!canBuy || quantity > availableStock) return;
    onAddToCart({ productId: product.id, colorId: activeColor?.id, sizeId: selectedSize?.id, quantity });
    setSheetOpen(false);
  }
  function proceed() {
    if (!canBuy || quantity > availableStock) return;
    onProceedToCheckout({ productId: product.id, colorId: activeColor?.id, sizeId: selectedSize?.id, quantity });
    setSheetOpen(false);
  }
  function copyLink() {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="product-details pb-24 md:pb-0">
      <nav aria-label="ব্রেডক্রাম্ব" style={{ gridColumn: "1 / -1" }} className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
        <Link href="/" className="hover:underline">হোম</Link>
        <span aria-hidden="true">›</span>
        {categoryName && (
          <>
            <Link href={categoryHref} className="hover:underline">{categoryName}</Link>
            <span aria-hidden="true">›</span>
          </>
        )}
        <span className="font-medium text-[var(--ink)]">{cleanProductText(product.name)}</span>
      </nav>

      <section className="product-gallery">
        <div
          className="main-product-image relative cursor-zoom-in"
          onClick={() => { setLightboxZoomed(false); setLightboxOpen(true); }}
          style={{ overflow: "hidden", cursor: "zoom-in" }}
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
            const y = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100));
            setZoomState({ x, y, active: true });
          }}
          onMouseLeave={() => setZoomState((prev) => ({ ...prev, active: false }))}
        >
          {/* Product images are expected to be trusted HTTPS URLs from the catalog. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={gallery[imageIndex]}
            alt={cleanProductText(product.name)}
            style={{
              transformOrigin: `${zoomState.x}% ${zoomState.y}%`,
              transform: zoomState.active ? "scale(1.85)" : "scale(1)",
              transition: zoomState.active ? "transform 0.1s ease-out" : "transform 0.25s ease-out",
            }}
          />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
            🔍 জুম করুন
          </span>
        </div>
        <div className="flex flex-nowrap gap-3 overflow-x-auto px-1 py-2">
          {productType === "variable" && colors.length > 0
            ? colors.map((color) => {
                const swatchImg = color.swatchImageUrl || color.imageUrls?.[0];
                const isSelected = activeColor?.id === color.id;
                return (
                  <button
                    type="button"
                    key={color.id}
                    className={isSelected ? "image-swatch swatch-thumb-btn selected shrink-0 p-0.5" : "image-swatch swatch-thumb-btn shrink-0 p-0.5"}
                    aria-label={color.name}
                    title={color.name}
                    aria-pressed={isSelected}
                    onClick={() => chooseColor(color)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {swatchImg ? <img src={swatchImg} alt="" /> : <span className="swatch-placeholder">{color.name.slice(0, 1)}</span>}
                    {isSelected && <b aria-hidden="true">✓</b>}
                  </button>
                );
              })
            : (product.imageUrls?.length ? product.imageUrls : ["/placeholder-product.png"]).map((url, index) => {
                const isSelected = imageIndex === index;
                return (
                  <button
                    type="button"
                    key={url + index}
                    className={isSelected ? "image-swatch swatch-thumb-btn selected shrink-0 p-0.5" : "image-swatch swatch-thumb-btn shrink-0 p-0.5"}
                    aria-label={`ছবি ${index + 1}`}
                    title={`ছবি ${index + 1}`}
                    aria-pressed={isSelected}
                    onClick={() => setImageIndex(index)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" />
                    {isSelected && <b aria-hidden="true">✓</b>}
                  </button>
                );
              })}
          {hasVideo && (
            <button type="button" className="video-thumb shrink-0" onClick={() => setVideoOpen(true)} aria-label="পণ্যের ভিডিও দেখুন" title="পণ্যের ভিডিও দেখুন">
              <span>▶</span><small>ভিডিও</small>
            </button>
          )}
        </div>
      </section>

      <section className="product-info">
        {categoryName && (
          <Link
            href={categoryHref}
            className="mb-2 inline-block rounded-full border border-[var(--border)] bg-[var(--cream)]/60 px-2.5 py-0.5 text-xs font-medium text-[var(--muted)] hover:underline"
          >
            {categoryName}
          </Link>
        )}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1>{cleanProductText(product.name)}</h1>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs font-medium transition hover:bg-[var(--surface-soft,#f8fafc)]"
            >
              {copied ? "কপি হয়েছে ✓" : "লিংক কপি"}
            </button>
            <WishlistButton
              item={{
                slug: product.slug || product.id,
                name: cleanProductText(product.name),
                price: unitPrice,
                image: gallery[0],
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="product-price">৳{unitPrice.toLocaleString("bn-BD")}</p>
          {discountPercent > 0 && (
            <>
              <del className="text-sm text-[var(--muted)]">৳{regularPrice.toLocaleString("bn-BD")}</del>
              <span className="rounded-full bg-[#b42318] px-2.5 py-0.5 text-xs font-bold text-white">
                -{discountPercent.toLocaleString("bn-BD")}%
              </span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className={availableStock > 0 ? "stock-available" : "stock-empty"}>{availableStock > 0 ? `স্টকে আছে: ${availableStock}` : "স্টক নেই"}</p>
          {availableStock > 0 && availableStock <= 5 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              আর মাত্র {availableStock.toLocaleString("bn-BD")}টি স্টকে আছে!
            </span>
          )}
        </div>
        {product.shortDescription && <p className="whitespace-pre-line break-words">{cleanProductText(product.shortDescription)}</p>}

        {productType === "variable" && (
          <div className="size-options"><h2>সাইজ</h2><div className="size-row">
            {(activeColor?.sizes ?? []).map((size) => {
              const stock = activeColor ? getAvailableColorSizeStock(activeColor, size) : 0;
              const disabled = !size.isActive || stock === 0;
              return <button type="button" key={size.id} disabled={disabled} aria-pressed={selectedSize?.id === size.id} className={selectedSize?.id === size.id ? "size-button selected" : "size-button"} onClick={() => { setSizeId(size.id); setQuantity(1); }}>
                {size.size}{disabled && <span aria-hidden="true"> ×</span>}
              </button>;
            })}
          </div></div>
        )}

        <div className="my-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            <Button variant="primary" size="lg" fullWidth className="cta-order-now whitespace-nowrap !px-2.5 !text-xs sm:!text-sm" disabled={!canBuy} onClick={buyNow}>এখনই কিনুন</Button>
            <Button variant="secondary" size="lg" fullWidth className="cta-add-cart whitespace-nowrap !px-2.5 !text-xs sm:!text-sm" disabled={!canBuy || quantity > availableStock || (productType === "variable" && !selectedSize)} onClick={addToCart}>কার্টে যোগ করুন</Button>
          </div>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1ebe5d]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
              <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.39-4.19-1.15l-.3-.17-3.12.82.83-3.04-.2-.32a8.188 8.188 0 0 1-1.26-4.38c.01-4.54 3.7-8.24 8.25-8.24M8.53 7.33c-.16 0-.43.06-.66.31-.22.25-.86.84-.86 2.06 0 1.21.88 2.38 1.01 2.55.12.16 1.71 2.61 4.14 3.66.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.47-.29-.25-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.25-.64.79-.78.96-.14.16-.29.18-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.34-.76-1.83-.2-.48-.41-.41-.55-.42-.14-.01-.31-.01-.47-.01" />
            </svg>
            WhatsApp-এ অর্ডার করুন
          </a>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--cream)]/50 p-3.5 text-xs space-y-1.5">
          <p>✓ ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে মূল্য পরিশোধ</p>
          <p>🚚 ঢাকা সিটিতে দ্রুত ডেলিভারি · সারাদেশে হোম ডেলিভারি</p>
          <p>↺ পণ্য গ্রহণের ৩ দিনের মধ্যে সহজ এক্সচেঞ্জ ও রিটার্ন</p>
        </div>
      </section>

      {videoOpen && hasVideo && <div className="media-modal" role="dialog" aria-modal="true" aria-label="পণ্যের ভিডিও" onClick={() => setVideoOpen(false)}>
        <div className="media-modal-content" onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => setVideoOpen(false)} aria-label="বন্ধ করুন">×</button>
{hostedVideo && product.videoUrl ? <video src={product.videoUrl} controls playsInline preload="metadata" /> : embedUrl ? <iframe src={embedUrl} title={cleanProductText(product.name) + " product video"} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : null}
        </div>
      </div>}

      {sheetOpen && <div className="quick-checkout-backdrop" role="presentation" onClick={() => setSheetOpen(false)}>
        <section className="quick-checkout-sheet" role="dialog" aria-modal="true" aria-label="দ্রুত অর্ডার" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="sheet-close" onClick={() => setSheetOpen(false)} aria-label="বন্ধ করুন">×</button>
          <div className="sheet-product">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery[0]} alt="" />
            <div><strong>{cleanProductText(product.name)}</strong><p>৳{unitPrice.toLocaleString("bn-BD")}{discountPercent > 0 && <del className="ml-1.5 text-xs opacity-70">৳{regularPrice.toLocaleString("bn-BD")}</del>} · স্টক {availableStock}</p></div>
          </div>
          {productType === "variable" && <>
            <h3>রঙ/ডিজাইন</h3><div className="swatch-row compact">{colors.map((color) => {
              const swatchImg = color.swatchImageUrl || color.imageUrls?.[0];
              return <button type="button" key={color.id} className={activeColor?.id === color.id ? "image-swatch selected" : "image-swatch"} aria-label={color.name} title={color.name} aria-pressed={activeColor?.id === color.id} onClick={() => chooseColor(color)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {swatchImg ? <img src={swatchImg} alt="" /> : <span className="swatch-placeholder">{color.name.slice(0, 1)}</span>}{activeColor?.id === color.id && <b aria-hidden="true">✓</b>}
              </button>;
            })}</div>
            <h3>সাইজ</h3><div className="size-row">{(activeColor?.sizes ?? []).map((size) => {
              const stock = activeColor ? getAvailableColorSizeStock(activeColor, size) : 0, disabled = !size.isActive || stock === 0;
              return <button type="button" key={size.id} disabled={disabled} className={selectedSize?.id === size.id ? "size-button selected" : "size-button"} onClick={() => { setSizeId(size.id); setQuantity(1); }}>{size.size}{disabled ? " ×" : ""}</button>;
            })}</div>
          </>}
          <div className="quantity-control"><span>পরিমাণ</span><div><button type="button" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button><strong>{quantity}</strong><button type="button" disabled={quantity >= availableStock} onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}>+</button></div></div>
          <div className="sheet-total"><div><small>মোট মূল্য</small><strong>৳{(unitPrice * quantity).toLocaleString("bn-BD")}</strong></div><div className="grid gap-2"><Button variant="secondary" fullWidth disabled={!canBuy || quantity > availableStock || (productType === "variable" && !selectedSize)} onClick={addToCart}>কার্টে যোগ করুন</Button><Button variant="primary" fullWidth disabled={!canBuy || quantity > availableStock || (productType === "variable" && !selectedSize)} onClick={proceed}>এখনই চেকআউট করুন</Button></div></div>
        </section>
      </div>}

      <section style={{ gridColumn: "1 / -1" }} className="mt-8 space-y-2">
        <details open className="rounded-xl border border-[var(--border)] bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold">পণ্যের বিবরণ</summary>
          <div className="mt-2 text-sm text-[var(--muted)] leading-relaxed">
            <p className="whitespace-pre-line break-words">{cleanProductText(product.description || product.shortDescription) || "পণ্যের বিস্তারিত তথ্য শীঘ্রই আপডেট করা হবে।"}</p>
          </div>
        </details>
        <details className="rounded-xl border border-[var(--border)] bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold">ডেলিভারি ও পেমেন্ট তথ্য</summary>
          <div className="mt-2 space-y-1 text-sm text-[var(--muted)] leading-relaxed">
            <p>ঢাকা সিটিতে দ্রুত ডেলিভারি এবং সারাদেশে হোম ডেলিভারি সুবিধা রয়েছে।</p>
            <p>ক্যাশ অন ডেলিভারি সুবিধার মাধ্যমে পণ্য হাতে পেয়ে মূল্য পরিশোধ করতে পারবেন।</p>
          </div>
        </details>
        <details className="rounded-xl border border-[var(--border)] bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold">যত্ন নির্দেশিকা</summary>
          <div className="mt-2 space-y-1 text-sm text-[var(--muted)] leading-relaxed">
            <p>হালকা ডিটারজেন্ট দিয়ে ঠান্ডা পানিতে আলতোভাবে ধুয়ে নিন।</p>
            <p>সরাসরি কড়া রোদে না শুকিয়ে ছায়াযুক্ত স্থানে শুকান।</p>
          </div>
        </details>
      </section>

      {relatedProducts.length > 0 && (
        <section aria-label="সম্পর্কিত পণ্য" style={{ gridColumn: "1 / -1" }} className="mt-10 border-t border-[var(--border)] pt-8">
          <h2 className="mb-5 text-xl font-bold">সম্পর্কিত পণ্য</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {relatedProducts.map((item) => {
              const itemType = item.productType ?? "variable";
              const firstColor = item.colors?.[0];
              const itemPrice = itemType === "simple"
                ? (item.salePrice ?? item.price ?? 0)
                : (firstColor?.sizes?.[0]?.salePrice ?? firstColor?.salePrice ?? firstColor?.sizes?.[0]?.price ?? firstColor?.price ?? item.salePrice ?? item.price ?? 0);
              const itemRegularPrice = itemType === "simple"
                ? (item.price ?? itemPrice)
                : (firstColor?.sizes?.[0]?.price ?? firstColor?.price ?? item.price ?? itemPrice);
              const itemDiscount = itemRegularPrice > itemPrice && itemRegularPrice > 0
                ? Math.round(((itemRegularPrice - itemPrice) / itemRegularPrice) * 100)
                : 0;
              const itemImage = (item as Product & { imageUrl?: string }).imageUrl || item.imageUrls?.[0] || firstColor?.imageUrls?.[0] || "/placeholder-product.png";
              const itemHref = `/products/${item.slug || item.id}`;
              return (
                <article key={item.id} className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-sm transition hover:shadow-md">
                  <Link href={itemHref} className="relative block aspect-square overflow-hidden bg-[var(--surface-soft,#f8fafc)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={itemImage} alt={item.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    {itemDiscount > 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-[#b42318] px-2 py-0.5 text-xs font-bold text-white">
                        -{itemDiscount.toLocaleString("bn-BD")}%
                      </span>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <h3 className="line-clamp-2 text-sm font-semibold">{item.name}</h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold">৳{itemPrice.toLocaleString("bn-BD")}</span>
                      {itemDiscount > 0 && (
                        <del className="text-xs text-[var(--muted)]">৳{itemRegularPrice.toLocaleString("bn-BD")}</del>
                      )}
                    </div>
                    <Link
                      href={itemHref}
                      className="mt-auto inline-flex items-center justify-center rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold transition hover:bg-[var(--surface-soft,#f1f5f9)]"
                    >
                      বিস্তারিত দেখুন
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <ProductReviews productId={product.id} productSlug={product.slug || product.id} productName={cleanProductText(product.name)} />

      <div className="mobile-sticky-order-bar md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="sticky-label block text-[11px]">মূল্য</span>
            <strong className="sticky-price text-base font-bold">৳{unitPrice.toLocaleString("bn-BD")}</strong>
          </div>
          <Button variant="primary" size="sm" className="whitespace-nowrap" disabled={!canBuy} onClick={buyNow}>এখনই কিনুন</Button>
        </div>
      </div>
      {lightboxOpen && gallery[imageIndex] && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="পণ্যের বড় ছবি"
          onClick={() => { setLightboxOpen(false); setLightboxZoomed(false); }}
        >
          <div className="mb-3 flex w-full max-w-3xl items-center justify-between text-white">
            <span className="text-xs font-medium text-white/80">
              {lightboxZoomed ? "স্বাভাবিক করতে ছবিতে ট্যাপ করুন" : "বড় করে দেখতে ছবিতে ট্যাপ করুন"}
            </span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setLightboxOpen(false); setLightboxZoomed(false); }}
              className="rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-bold text-white hover:bg-white/25"
              aria-label="বন্ধ করুন"
            >
              ✕ বন্ধ করুন
            </button>
          </div>
          <div
            className="relative flex max-h-[82vh] w-full max-w-3xl items-center justify-center overflow-auto rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={gallery[imageIndex]}
              alt={product.name}
              onClick={() => setLightboxZoomed((prev) => !prev)}
              className={`max-h-[80vh] w-auto cursor-pointer rounded-lg object-contain transition-transform duration-300 ${
                lightboxZoomed ? "scale-[1.85] sm:scale-[2.1] cursor-zoom-out" : "scale-100 cursor-zoom-in"
              }`}
            />
          </div>
        </div>
      )}
    </main>
  );
}
