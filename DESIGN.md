# DESIGN.md — Siyabah Yasmin

## Design Direction

**Quiet Luxury — Concept A** (human-crafted Bengali boutique feel, zero generic AI-slop templates, photo-first presentation).

## Palette (CSS Variables)

### Light Mode
- `--bg`: `#fbf7ef` (ivory cream)
- `--panel`: `#ffffff` / `#fffdf9` (warm white)
- `--green`: `#06452f` (deep emerald)
- `--green2`: `#0b6844`
- Champagne gold accents: `#d9ad45` / `#f6df9a`
- `--ink`: `#172c27` (dark ink)
- `--muted`: `#4f5c54` (readable muted, WCAG AA `>= 4.5:1` — do NOT use `#778078`)

### Dark Mode (`html[data-theme="dark"]`)
- `--bg`: `#0e1714`
- `--panel`: `#15231e`
- `--ink`: `#f3f1ea` (cream, forced with `!important` where needed)
- `--muted`: `#a8b8b0`
- `--line`: `#1f4f3c` / `#2c3f37`
- Emerald + gold accents
- Never hardcode light backgrounds (`#f8fafc`, `bg-white`, `bg-slate-50`).

## Typography (Configurable via `/admin/settings/appearance`)

- **Bengali fonts:** `Hind Siliguri` (default), `Noto Sans Bengali`, `Tiro Bangla`, `Baloo Da 2`, `Anek Bangla`.
- **English fonts:** `Plus Jakarta Sans` (default), `Poppins`, `DM Sans`, `Playfair Display`, `Inter`.
- **Hierarchy rules:**
  - Body: `15–16px`
  - Section `h2`: `>= 20–24px` (weight `600–700`)
  - Product titles: `>= 14–15px` (never smaller than trust labels)
  - No `h2` smaller than body text
  - Always use consistent Bengali numerals (`bn-BD`: `৳১,১৯৯`, `-২৬%`) on every storefront page.

## Anti-AI-Slop Rules (Impeccable-aligned)

1. **No nested boxes:** Maximum border depth `1` on grids/cards, `2` max inside product detail cards. Remove decorative orbiting cards with nested borders (`depth 3`).
2. **Restrained pills & shadows:** Reserve `rounded-full` pills strictly for compact status badges or active filters—avoid 30+ pills per page. Keep shadows subtle and uniform (do not stack 50–60 heavy shadows).
3. **Clear CTA hierarchy:** One clear primary CTA (`অর্ডার নাও` / `এখনই কিনুন` in emerald `#06452f` + gold `#f6df9a`), secondary outlined button (`কার্টে যোগ করুন`), and WCAG-safe WhatsApp button (use dark `#075E54` or `#128C4A` with white text, NOT `#25D366` white-on-neon-green which is `1.98:1`).
4. **WCAG AA contrast (`>= 4.5:1`):** Every visible text, breadcrumb, stock label (`স্টকে আছে`), benefit number, and button must pass `>= 4.5:1` in both light and dark modes.
5. **Consistent site chrome:** Use the same `<StoreHeader />` (with Cart, Track Order, Account, Search) and unified 3-column `<StoreFooter />` across `/`, `/shop`, and `/products/[slug]`.
6. **Clean copy & data:** Never expose raw HTML entities (`&amp;`), `[span_1]` artifacts, or duplicate product cards in Related Products.

## Current Live Audit Notes (to resolve post-Build #762 deploy)

- **Already fixed in repo (awaiting cPanel upload):**
  - Dark-mode `--ink` override (`fd130c1`)
  - Configurable Google Fonts (`/admin/settings/appearance`)
  - Full-width sticky Order Now bar (`21789c8`)
- **Still open:**
  - WhatsApp CTA contrast (`#25D366` -> `#0b6844`/`#128C4A`)
  - Light muted contrast (`#778078` -> `#4f5c54`)
  - Dark-mode stock label contrast & hardcoded `#f8fafc` related image frames
  - Consistent Bengali numerals across Home vs. Shop
  - Unified Header/Footer on `/shop` and `/products/[slug]`
  - Hero depth-3 orbit simplification
  - Cleaning `&amp;` + duplicate entries in Related Products data
