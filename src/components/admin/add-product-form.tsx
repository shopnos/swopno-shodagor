"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Product, ProductColor, ProductType, ProductSizeVariant } from "@/types/catalog";
import { validateColorSizes } from "@/lib/catalog/validation";

export type ProductDraft = {
  name: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  tags: string[];
  productType: ProductType;
  sku?: string;
  price?: number;
  costPrice?: number;
  salePrice?: number;
  stockQuantity?: number;
  videoUrl?: string;
  imageUrls: string[];
  colors: ProductColor[];
};

const blankSize = (): ProductSizeVariant => ({
  id: crypto.randomUUID(), size: "", isActive: true,
});
const blankColor = (): ProductColor => ({
  id: crypto.randomUUID(), name: "", swatchImageUrl: "", imageUrls: [], price: 0, stockQuantity: 0, sizes: [blankSize()], sortOrder: 0,
});
const CUSTOM_CATEGORY_VALUE = "__custom__";
const DEFAULT_CATEGORIES = [
  "Saree",
  "Winter Wear",
  "Women's Fashion",
  "Men's Fashion",
  "Kids",
  "Home & Kitchen",
  "Accessories",
  "Lifestyle",
];
type StoreSubCategoryItem = { id?: string; name?: string };
type StoreCategoryItem = { id?: string; name?: string; parentId?: string | null; subCategories?: StoreSubCategoryItem[]; children?: StoreSubCategoryItem[] };
type StoreProductItem = { categoryName?: string; status?: string; isActive?: boolean };
type CategoryOption = { id: string; name: string; subCategories: string[] };

export function AdminAddProductForm({ onSave, onUploadImage, onUploadVideo, initialProduct }: { onSave: (draft: ProductDraft) => Promise<void> | void; onUploadImage?: (file: File, folder?: string) => Promise<string>; onUploadVideo?: (file: File, folder?: string) => Promise<string>; initialProduct?: Product }) {
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [categoryName, setCategoryName] = useState(initialProduct?.categoryName ?? "");
  const [shortDescription, setShortDescription] = useState(initialProduct?.shortDescription ?? "");
  const [description, setDescription] = useState(initialProduct?.description ?? "");
  const [tagsText, setTagsText] = useState(initialProduct?.tags.join(", ") ?? "");
  const [categories, setCategories] = useState<CategoryOption[]>(() =>
    DEFAULT_CATEGORIES.map((c, idx) => ({ id: `default-${idx}`, name: c, subCategories: [] }))
  );
  const [selectedMain, setSelectedMain] = useState("");
  const [selectedSub, setSelectedSub] = useState("");
  const [customCategory, setCustomCategory] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      const mergedMap = new Map<string, CategoryOption>();
      const ensureCategory = (rawName: string, idHint?: string) => {
        const clean = rawName.trim();
        if (!clean) return null;
        const key = clean.toLowerCase();
        const existing = mergedMap.get(key);
        if (existing) return existing;
        const created: CategoryOption = { id: idHint ?? `cat-${key}`, name: clean, subCategories: [] };
        mergedMap.set(key, created);
        return created;
      };

      DEFAULT_CATEGORIES.forEach((c, idx) => ensureCategory(c, `default-${idx}`));

      const [catRes, prodRes] = await Promise.allSettled([
        fetch("/api/store/categories").then((res) => (res.ok ? res.json() : null)),
        fetch("/api/store/products").then((res) => (res.ok ? res.json() : null)),
      ]);

      if (cancelled) return;

      if (catRes.status === "fulfilled" && catRes.value) {
        const data: unknown = catRes.value;
        const raw: StoreCategoryItem[] = Array.isArray(data)
          ? data
          : data !== null && typeof data === "object" && "categories" in data && Array.isArray((data as { categories: unknown }).categories)
            ? (data as { categories: StoreCategoryItem[] }).categories
            : data !== null && typeof data === "object" && "items" in data && Array.isArray((data as { items: unknown }).items)
              ? (data as { items: StoreCategoryItem[] }).items
              : [];
        const mains = raw.filter((c) => !c.parentId && typeof c.name === "string" && c.name.trim());
        mains.forEach((m, idx) => {
          const entry = ensureCategory(m.name ?? "", m.id ?? String(idx));
          if (!entry) return;
          const nested = [...(m.subCategories ?? []), ...(m.children ?? [])].map((s) => (s.name ?? "").trim()).filter(Boolean);
          const flat = raw
            .filter((c) => c.parentId && m.id && c.parentId === m.id && typeof c.name === "string" && c.name.trim())
            .map((c) => (c.name ?? "").trim());
          entry.subCategories = Array.from(new Set([...entry.subCategories, ...nested, ...flat]));
        });
      }

      if (prodRes.status === "fulfilled" && prodRes.value) {
        const data: unknown = prodRes.value;
        const rawProducts: StoreProductItem[] = Array.isArray(data)
          ? data
          : data !== null && typeof data === "object" && "products" in data && Array.isArray((data as { products: unknown }).products)
            ? (data as { products: StoreProductItem[] }).products
            : data !== null && typeof data === "object" && "items" in data && Array.isArray((data as { items: unknown }).items)
              ? (data as { items: StoreProductItem[] }).items
              : [];
        rawProducts.forEach((p) => {
          if (p.isActive === false || p.status === "draft" || p.status === "archived") return;
          const rawCat = typeof p.categoryName === "string" ? p.categoryName.trim() : "";
          if (!rawCat) return;
          const parts = rawCat.split(">").map((part) => part.trim()).filter(Boolean);
          if (!parts.length) return;
          const entry = ensureCategory(parts[0]);
          if (entry && parts[1] && !entry.subCategories.includes(parts[1])) {
            entry.subCategories = [...entry.subCategories, parts[1]];
          }
        });
      }

      const merged = Array.from(mergedMap.values());
      setCategories(merged);

      const initial = (initialProduct?.categoryName ?? "").trim();
      if (initial) {
        const parts = initial.split(">").map((p) => p.trim()).filter(Boolean);
        const match = merged.find((c) => c.name === parts[0]);
        if (match) {
          setSelectedMain(match.name);
          if (parts[1] && match.subCategories.includes(parts[1])) {
            setSelectedSub(parts[1]);
          } else if (parts[1]) {
            setSelectedMain(CUSTOM_CATEGORY_VALUE);
            setCustomCategory(initial);
          }
        } else {
          setSelectedMain(CUSTOM_CATEGORY_VALUE);
          setCustomCategory(initial);
        }
      }
    }
    loadCategories().catch(() => {});
    return () => { cancelled = true; };
  }, [initialProduct?.categoryName]);

  const activeCategoryObj = useMemo(() => categories.find((c) => c.name === selectedMain), [categories, selectedMain]);
  const [productType, setProductType] = useState<ProductType>(initialProduct?.productType ?? "simple");
  const [sku, setSku] = useState(initialProduct?.sku ?? "");
  const [price, setPrice] = useState(initialProduct?.price ?? 0);
  const [costPrice, setCostPrice] = useState<number | undefined>(initialProduct?.costPrice);
  const [salePrice, setSalePrice] = useState<number | undefined>(initialProduct?.salePrice);
  const [stockQuantity, setStockQuantity] = useState(initialProduct?.stockQuantity ?? 0);
  const [videoUrl, setVideoUrl] = useState(initialProduct?.videoUrl ?? "");
  const [imageUrlsText, setImageUrlsText] = useState(initialProduct?.imageUrls.join("\n") ?? "");
  const [colors, setColors] = useState<ProductColor[]>(initialProduct?.colors ? JSON.parse(JSON.stringify(initialProduct.colors)) as ProductColor[] : [blankColor()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const variationErrors = useMemo(() => productType === "variable" ? validateColorSizes(colors) : [], [productType, colors]);

  function updateColor(index: number, patch: Partial<ProductColor>) {
    setColors((current) => current.map((color, i) => i === index ? { ...color, ...patch } : color));
  }
  function updateSize(colorIndex: number, sizeIndex: number, patch: Partial<ProductSizeVariant>) {
    setColors((current) => current.map((color, ci) => ci !== colorIndex ? color : {
      ...color, sizes: color.sizes.map((size, si) => si === sizeIndex ? { ...size, ...patch } : size),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!name.trim()) return setError("পণ্যের নাম লিখুন।");
    if (productType === "simple") {
      if (!sku.trim() || !Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
        return setError("Simple Product-এর SKU, মূল্য ও স্টক সঠিকভাবে দিন।");
      }
      if (salePrice !== undefined && (salePrice < 0 || salePrice >= price)) return setError("Sale Price মূল্যের চেয়ে কম হতে হবে।");
    } else if (variationErrors.length) return setError(variationErrors.join(" "));
    if (videoUrl && !/^https:\/\//i.test(videoUrl.trim())) {
      return setError("সঠিক HTTPS ভিডিও URL দিন।");
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(), categoryName: categoryName.trim(), shortDescription: shortDescription.trim(), description: description.trim(), tags: tagsText.split(",").map((tag) => tag.trim()).filter(Boolean), productType,
        ...(productType === "simple" ? { sku: sku.trim().toUpperCase(), price, ...(costPrice !== undefined ? { costPrice } : {}), salePrice, stockQuantity } : {}),
        videoUrl: videoUrl.trim() || undefined,
        imageUrls: imageUrlsText.split("\n").map((url) => url.trim()).filter(Boolean),
        colors: productType === "variable" ? colors : [],
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "পণ্য সংরক্ষণ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-product-form" onSubmit={submit}>
      <h1>{initialProduct ? "পণ্য সম্পাদনা" : "নতুন পণ্য যোগ করুন"}</h1>
      <label>পণ্যের নাম<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
      <label>ক্যাটাগরি<select value={selectedMain} onChange={(e) => { const v = e.target.value; setSelectedMain(v); setSelectedSub(""); setCategoryName(v === CUSTOM_CATEGORY_VALUE ? customCategory : v); }}><option value="">ক্যাটাগরি নির্বাচন করুন</option>{categories.map((c) => (<option key={c.id} value={c.name}>{c.name}</option>))}<option value={CUSTOM_CATEGORY_VALUE}>অন্যান্য (নিজে লিখুন)</option></select></label>
      {selectedMain === CUSTOM_CATEGORY_VALUE && (<label>কাস্টম ক্যাটাগরির নাম<input value={customCategory} onChange={(e) => { setCustomCategory(e.target.value); setCategoryName(e.target.value); }} placeholder="যেমন স্মার্টফোন" /></label>)}
      {activeCategoryObj && activeCategoryObj.subCategories.length > 0 && (<label>সাব-ক্যাটাগরি<select value={selectedSub} onChange={(e) => { const v = e.target.value; setSelectedSub(v); setCategoryName(v ? `${selectedMain} > ${v}` : selectedMain); }}><option value="">সাব-ক্যাটাগরি নির্বাচন করুন (ঐচ্ছিক)</option>{activeCategoryObj.subCategories.map((sub) => (<option key={sub} value={sub}>{sub}</option>))}</select></label>)}
      <label>শর্ট ডেস্ক্রিপশন / সংক্ষিপ্ত বিবরণ<textarea value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} rows={3} maxLength={300} placeholder="পণ্যের সংক্ষিপ্ত পরিচিতি" /></label>
      <label>ফুল ডেস্ক্রিপশন / বিস্তারিত বিবরণ<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={7} maxLength={10000} placeholder="পণ্যের বৈশিষ্ট্য, উপাদান, ব্যবহারবিধি ও অন্যান্য বিস্তারিত তথ্য" /></label>
      <label>ট্যাগ (কমা দিয়ে আলাদা করুন)<input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="Samsung, Smartphone, Android" /></label>
      <fieldset><legend>পণ্যের ধরন</legend>
        <label><input type="radio" checked={productType === "simple"} onChange={() => setProductType("simple")} /> Simple Product</label>
        <label><input type="radio" checked={productType === "variable"} onChange={() => setProductType("variable")} /> Variable Product</label>
      </fieldset>

      {productType === "simple" ? (
        <section className="form-grid">
          <label>SKU<input value={sku} onChange={(e) => setSku(e.target.value)} required /></label>
          <label>বিক্রয় মূল্য (৳)<input type="number" min="0" value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label>
          <label>ক্রয়মূল্য (৳)<input type="number" min="0" value={costPrice ?? ""} onChange={(e) => setCostPrice(e.target.value === "" ? undefined : Number(e.target.value))} /></label>
          <label>Sale Price (৳)<input type="number" min="0" value={salePrice ?? ""} onChange={(e) => setSalePrice(e.target.value === "" ? undefined : Number(e.target.value))} /></label>
          <label>স্টক<input type="number" min="0" value={stockQuantity} onChange={(e) => setStockQuantity(Number(e.target.value))} /></label>
        </section>
      ) : (
        <section>
          <h2>Color / Design এবং Size Variations</h2><p className="text-sm text-[#68766d]">প্রতিটি কালারের মূল্য ও সাধারণ স্টক একবার দিন। সাইজের আলাদা স্টক না দিলে সেটি কালারের স্টক থেকেই হিসাব হবে। SKU সিস্টেম নিজে তৈরি করবে।</p>
          {colors.map((color, ci) => (
            <fieldset key={color.id} className="variation-editor">
              <legend>Color / Design {ci + 1}</legend>
              <label>নাম<input value={color.name} onChange={(e) => updateColor(ci, { name: e.target.value })} placeholder="যেমন Navy Blue" /></label>
              <div className="form-grid">
                <label>বিক্রয় মূল্য (৳)<input type="number" min="0" value={color.price ?? ""} onChange={(e) => updateColor(ci, { price: Number(e.target.value) })} /></label>
                <label>ক্রয়মূল্য (৳)<input type="number" min="0" value={color.costPrice ?? ""} onChange={(e) => updateColor(ci, { costPrice: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
                <label>Sale Price (৳)<input type="number" min="0" value={color.salePrice ?? ""} onChange={(e) => updateColor(ci, { salePrice: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
                <label>এই কালারের মোট স্টক<input type="number" min="0" value={color.stockQuantity ?? ""} onChange={(e) => updateColor(ci, { stockQuantity: Number(e.target.value) })} /></label>
              </div>
              <p className="text-xs text-[#68766d]">এই কালারের স্টক সব সাইজের জন্য একসঙ্গে ব্যবহার হবে। কোনো সাইজের স্টক আলাদা হলে শুধু সেই সাইজের ঘরে পরিমাণ লিখুন।</p>
              <label>Swatch Image URL<input type="url" value={color.swatchImageUrl ?? ""} onChange={(e) => updateColor(ci, { swatchImageUrl: e.target.value })} placeholder="https://..." /></label>
              <label>অথবা Swatch Image Upload<input type="file" accept="image/*" disabled={!onUploadImage || uploading} onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file || !onUploadImage) return;
                setUploading(true); setError("");
                try { updateColor(ci, { swatchImageUrl: await onUploadImage(file, "swatches") }); }
                catch (cause) { setError(cause instanceof Error ? cause.message : "Swatch image upload ব্যর্থ হয়েছে।"); }
                finally { setUploading(false); event.target.value = ""; }
              }} /></label>
              <label>এই রঙের ছবি URL (প্রতি লাইনে একটি)<textarea value={color.imageUrls.join("\n")} onChange={(e) => updateColor(ci, { imageUrls: e.target.value.split("\n").map((v) => v.trim()).filter(Boolean) })} /></label>
              <label>অথবা এই রঙের একাধিক ছবি আপলোড<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple disabled={!onUploadImage || uploading} onChange={async (event) => {
                const files = Array.from(event.target.files ?? []);
                if (!files.length || !onUploadImage) return;
                setUploading(true); setError("");
                try {
                  const urls = await Promise.all(files.map((file) => onUploadImage(file, "color-gallery")));
                  updateColor(ci, { imageUrls: [...color.imageUrls, ...urls] });
                } catch (cause) { setError(cause instanceof Error ? cause.message : "ছবি আপলোড ব্যর্থ হয়েছে।"); }
                finally { setUploading(false); event.target.value = ""; }
              }} /></label>
              {color.sizes.map((size, si) => (
                <div className="form-grid size-editor" key={size.id}>
                  <label>Size<input value={size.size} onChange={(e) => updateSize(ci, si, { size: e.target.value })} placeholder="M / L / XL" /></label>
                  <label>আলাদা স্টক (ঐচ্ছিক)<input type="number" min="0" value={size.stockQuantity ?? ""} onChange={(e) => updateSize(ci, si, { stockQuantity: e.target.value === "" ? undefined : Number(e.target.value), reservedQuantity: e.target.value === "" ? undefined : 0 })} placeholder="ফাঁকা রাখলে কালারের স্টক" /></label>
                  <button type="button" onClick={() => updateColor(ci, { sizes: color.sizes.filter((_, i) => i !== si) })} disabled={color.sizes.length === 1}>Size বাদ দিন</button>
                </div>
              ))}
              <button type="button" onClick={() => updateColor(ci, { sizes: [...color.sizes, blankSize()] })}>+ Size যোগ করুন</button>
              <button type="button" onClick={() => setColors((current) => current.filter((_, i) => i !== ci))} disabled={colors.length === 1}>Color বাদ দিন</button>
            </fieldset>
          ))}
          <button type="button" onClick={() => setColors((current) => [...current, blankColor()])}>+ Color / Design যোগ করুন</button>
        </section>
      )}

      <label>ভিডিও URL (ঐচ্ছিক, YouTube বা আপলোড করা ভিডিও)<input type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://..." /></label>
      <label>অথবা সরাসরি পণ্যের ভিডিও আপলোড করুন (সর্বোচ্চ ৩০ সেকেন্ড)
        <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={!onUploadVideo || uploadingVideo || saving} onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file || !onUploadVideo) return;
          setUploadingVideo(true); setError("");
          try { setVideoUrl(await onUploadVideo(file, "videos")); }
          catch (cause) { setError(cause instanceof Error ? cause.message : "ভিডিও আপলোড ব্যর্থ হয়েছে।"); }
          finally { setUploadingVideo(false); event.target.value = ""; }
        }} />
      </label>
      {uploadingVideo && <p role="status">ভিডিও আপলোড হচ্ছে, অপেক্ষা করুন...</p>}
      <label>Product Image URLs (প্রতি লাইনে একটি)<textarea value={imageUrlsText} onChange={(e) => setImageUrlsText(e.target.value)} /></label>
      <label>অথবা একাধিক Product Image আপলোড করুন<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple disabled={!onUploadImage || uploading} onChange={async (event) => {
        const files = Array.from(event.target.files ?? []);
        if (!files.length || !onUploadImage) return;
        setUploading(true); setError("");
        try {
          const urls = await Promise.all(files.map((file) => onUploadImage(file, "product-gallery")));
          setImageUrlsText((current) => [...current.split("\n").map((url) => url.trim()).filter(Boolean), ...urls].join("\n"));
        } catch (cause) { setError(cause instanceof Error ? cause.message : "ছবি আপলোড ব্যর্থ হয়েছে।"); }
        finally { setUploading(false); event.target.value = ""; }
      }} /></label>
      {uploading && <p role="status">ছবি আপলোড হচ্ছে, অপেক্ষা করুন...</p>}
      {!onUploadImage && <small>মিডিয়া স্টোরেজ সংযুক্ত হলে সরাসরি ছবি আপলোড করা যাবে।</small>}
      {error && <p role="alert" className="form-error">{error}</p>}
      <button type="submit" disabled={saving || uploading || uploadingVideo || (productType === "variable" && variationErrors.length > 0)}>{saving ? "সংরক্ষণ হচ্ছে..." : "পণ্য সংরক্ষণ করুন"}</button>
    </form>
  );
}
