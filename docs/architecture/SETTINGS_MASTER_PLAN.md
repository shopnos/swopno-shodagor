# Siyabah Yasmin — Full Admin Settings Master Plan

> Status: **Planned / Pending Client Approval** (no application code changed yet)
> Brand: **Siyabah Yasmin (`https://siyabah.shop`)**
> Target Hosting: **Ummah Host BD cPanel (Node.js / Passenger)** · Media: **ImageKit**

## 1. Current Baseline vs. Target Scope

Already in codebase (`feature/siyabah-rebrand`):
- `src/app/admin/settings/brand/page.tsx`: Store names, tagline, description, 4 ImageKit brand assets, 5 colors (`primary`, `secondary`, `background`, `text`, `accent`), browser title, meta description, footer description, copyright, Draft/Publish/Version History/Restore.
- `src/app/admin/integrations/page.tsx`: 4 super_admin flags only (`bkashEnabled`, `smsEnabled`, `courierEnabled`, `fraudCheckerEnabled`).
- `docs/architecture/admin-settings-data-contract.md`: Data contract for `settings/contact` (including `floatingEnabled` & `floatingChannel`), `settings/footer`, `pages/{pageId}`, and 3-level `categories/{categoryId}`.

## 2. Theme System Clarification (Next.js vs WordPress)

Because this app uses **Next.js + Tailwind CSS** (not WordPress), third-party WordPress `.zip` themes cannot be uploaded directly.
Instead, the safe supported approach is:
1. **Built-in Theme Presets (1-click switch):** Pre-built cohesive themes (`Emerald Classic`, `Royal Gold`, `Minimal Cream`, `Festive Rose`).
2. **Safe Theme Token JSON Import/Export:** Upload/download a lightweight `theme.json` (colors, fonts, button radius, layout toggles) to switch the store look immediately without code risks.

## 3. 9-Tab Settings Architecture

1. **Brand & Identity** *(expand existing `brand/page.tsx`)*
2. **Theme, Colors, Typography & Buttons** *(presets, button colors/radius, badge colors, safe `theme.json` import/export)*
3. **Banners, Sliders & Category Media** *(homepage hero desktop/mobile, promo banners, category thumbnails & banners via ImageKit)*
4. **Storefront Texts & Section Controls** *(announcement bar, button labels, section show/hide toggles)*
5. **Contact, Floating Bubble, Footer & Legal Pages** *(WhatsApp / Messenger / Phone / IMO floating bubble across all storefront pages, footer links, Privacy/Return/Terms/About/Contact)*
6. **Delivery Zones & Weight-Based Rates** *(default base rate for 1 kg: Dhaka ৳70, Surrounding ৳100, Outside ৳120; configurable additional per-kg rate or 2kg/3kg slab rates; free delivery threshold; future courier hooks)*
7. **Payment Methods** *(COD active by default; bKash, Nagad, Rocket configurable in Manual/Personal Send Money & Cash Out modes with TrxID field, plus future Merchant API server-side status)*
8. **Marketing, Pixel & Google Tags** *(Meta Pixel ID, Conversions API server flag, GTM ID, GA4 Measurement ID, Search Console verification, TikTok Pixel)*
9. **System, Orders & Advanced** *(Invoice branding, order number format, SMS/Email templates, maintenance mode, coupon/popup controls, Draft/Publish/Rollback, JSON backup, role access & audit logs)*

## 4. Security Rule

- Public storefront settings (colors, texts, banners, delivery rates, Pixel/GTM IDs) live in published settings documents.
- Secrets (API keys, private keys, merchant payment credentials, SMS/Firebase secrets) MUST remain server-side in cPanel environment variables and never be exposed in client Firestore documents.

## 5. Phased Rollout

- **Phase 1 (Current preview):** Settings Hub, Theme + Floating Bubble, Weight-Based Delivery, COD + Manual MFS (bKash/Nagad/Rocket).
- **Phase 2:** Banners/Category Media, Storefront Texts, Legal Pages.
- **Phase 3:** Marketing Pixels/GTM/GA4, Invoices, SMS Templates, Backup/Audit Logs.
