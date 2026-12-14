"use client";

import { useMemo, useState } from "react";
import type { Product, ProductColor } from "@/types/catalog";
import { getAvailableColorSizeStock } from "@/lib/catalog/validation";

type Props = {
  product: Product;
  onProceedToCheckout: (selection: { productId: string; colorId?: string; sizeId?: string; quantity: number }) => void;
  onAddToCart: (selection: { productId: string; colorId?: string; sizeId?: string; quantity: number }) => void;
};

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

  const selectedSize = activeColor?.sizes.find((size) => size.id === sizeId);
  const availableStock = productType === "simple"
    ? Math.max(0, (product.stockQuantity ?? 0) - (product.reservedQuantity ?? 0))
    : selectedSize && activeColor ? getAvailableColorSizeStock(activeColor, selectedSize) : 0;
  const unitPrice = productType === "simple"
    ? (product.salePrice ?? product.price ?? 0)
    : selectedSize && activeColor ? (selectedSize.salePrice ?? activeColor.salePrice ?? selectedSize.price ?? activeColor.price ?? 0) : 0;
  const gallery = useMemo(() => {
    const images = productType === "variable" && activeColor?.imageUrls.length
      ? activeColor.imageUrls : product.imageUrls;
    return images.length ? images : ["/placeholder-product.png"];
  }, [product.imageUrls, productType, activeColor]);
  const embedUrl = youtubeEmbed(product.videoUrl);
  const hostedVideo = Boolean(product.videoUrl && /\.(mp4|webm|mov)(?:$|[?#])/i.test(product.videoUrl));
  const hasVideo = Boolean(embedUrl || hostedVideo);
  const canBuy = product.status === "active" && availableStock > 0 && (productType === "simple" || Boolean(selectedSize?.isActive));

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

  return (
    <main className="product-details">
      <section className="product-gallery">
        <div className="main-product-image">
          {/* Product images are expected to be trusted HTTPS URLs from the catalog. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={gallery[imageIndex]} alt={product.name} />
        </div>
        <div className="product-thumbnails">
          {gallery.map((url, index) => <button type="button" key={url + index} aria-label={`ছবি ${index + 1}`} aria-pressed={imageIndex === index} onClick={() => setImageIndex(index)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" />
          </button>)}
          {hasVideo && <button type="button" className="video-thumb" onClick={() => setVideoOpen(true)} aria-label="পণ্যের ভিডিও দেখুন">
            <span>▶</span><small>ভিডিও</small>
          </button>}
        </div>
      </section>

      <section className="product-info">
        <h1>{product.name}</h1>
        <p className="product-price">৳{unitPrice.toLocaleString("en-US")}</p>
        <p className={availableStock > 0 ? "stock-available" : "stock-empty"}>{availableStock > 0 ? `স্টকে আছে: ${availableStock}` : "স্টক নেই"}</p>
        {product.shortDescription && <p>{product.shortDescription}</p>}

        {productType === "variable" && <>
          <div className="color-swatches"><h2>Color / Design</h2><div className="swatch-row">
            {colors.map((color) => <button type="button" key={color.id} className={activeColor?.id === color.id ? "image-swatch selected" : "image-swatch"} aria-pressed={activeColor?.id === color.id} onClick={() => chooseColor(color)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {color.swatchImageUrl ? <img src={color.swatchImageUrl} alt="" /> : <span className="swatch-placeholder">{color.name.slice(0, 1)}</span>}
              <span>{color.name}</span>{activeColor?.id === color.id && <b aria-hidden="true">✓</b>}
            </button>)}
          </div></div>
          <div className="size-options"><h2>Size</h2><div className="size-row">
            {(activeColor?.sizes ?? []).map((size) => {
              const stock = activeColor ? getAvailableColorSizeStock(activeColor, size) : 0;
              const disabled = !size.isActive || stock === 0;
              return <button type="button" key={size.id} disabled={disabled} aria-pressed={selectedSize?.id === size.id} className={selectedSize?.id === size.id ? "size-button selected" : "size-button"} onClick={() => { setSizeId(size.id); setQuantity(1); }}>
                {size.size}{disabled && <span aria-hidden="true"> ×</span>}
              </button>;
            })}
          </div></div>
        </>}
        <button type="button" className="buy-now-button" disabled={!canBuy} onClick={buyNow}>এখনই কিনুন</button>
      </section>

      {videoOpen && hasVideo && <div className="media-modal" role="dialog" aria-modal="true" aria-label="পণ্যের ভিডিও" onClick={() => setVideoOpen(false)}>
        <div className="media-modal-content" onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => setVideoOpen(false)} aria-label="বন্ধ করুন">×</button>
{hostedVideo && product.videoUrl ? <video src={product.videoUrl} controls playsInline preload="metadata" /> : embedUrl ? <iframe src={embedUrl} title={product.name + " product video"} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : null}
        </div>
      </div>}

      {sheetOpen && <div className="quick-checkout-backdrop" role="presentation" onClick={() => setSheetOpen(false)}>
        <section className="quick-checkout-sheet" role="dialog" aria-modal="true" aria-label="দ্রুত অর্ডার" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="sheet-close" onClick={() => setSheetOpen(false)} aria-label="বন্ধ করুন">×</button>
          <div className="sheet-product">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery[0]} alt="" />
            <div><strong>{product.name}</strong><p>৳{unitPrice.toLocaleString("en-US")} · স্টক {availableStock}</p></div>
          </div>
          {productType === "variable" && <>
            <h3>Color / Design</h3><div className="swatch-row compact">{colors.map((color) => <button type="button" key={color.id} className={activeColor?.id === color.id ? "image-swatch selected" : "image-swatch"} onClick={() => chooseColor(color)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {color.swatchImageUrl ? <img src={color.swatchImageUrl} alt="" /> : <span className="swatch-placeholder">{color.name.slice(0, 1)}</span>}<span>{color.name}</span>{activeColor?.id === color.id && <b>✓</b>}
            </button>)}</div>
            <h3>Size</h3><div className="size-row">{(activeColor?.sizes ?? []).map((size) => {
              const stock = activeColor ? getAvailableColorSizeStock(activeColor, size) : 0, disabled = !size.isActive || stock === 0;
              return <button type="button" key={size.id} disabled={disabled} className={selectedSize?.id === size.id ? "size-button selected" : "size-button"} onClick={() => { setSizeId(size.id); setQuantity(1); }}>{size.size}{disabled ? " ×" : ""}</button>;
            })}</div>
          </>}
          <div className="quantity-control"><span>পরিমাণ</span><div><button type="button" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button><strong>{quantity}</strong><button type="button" disabled={quantity >= availableStock} onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}>+</button></div></div>
          <div className="sheet-total"><div><small>মোট মূল্য</small><strong>৳{(unitPrice * quantity).toLocaleString("en-US")}</strong></div><div className="grid gap-2"><button type="button" disabled={!canBuy || quantity > availableStock || (productType === "variable" && !selectedSize)} onClick={addToCart}>কার্টে যোগ করুন</button><button type="button" disabled={!canBuy || quantity > availableStock || (productType === "variable" && !selectedSize)} onClick={proceed}>এখনই Checkout করুন</button></div></div>
        </section>
      </div>}
    </main>
  );
}
